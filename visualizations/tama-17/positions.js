// Where every ship, BANG and each torpedo is at each second. No drawing here; the frames are engine/maths.js's.
// REC holds what BANG's four attack sheets give (NARA 74802746, scan pp. 16-24). The rest is worked out from it.
const REC = {
  a1: { own: 90, ownKn: 2.5, course: 160, speed: 10.5, dd: 1800, ak: [3000, 4000, 4890], ao: 2800, gyro: [13, 13, 13.5, 14, 345, 344], fire: [0, 8, 16, 24, 45, 53], hits: [130, 132, 159] },
  a2: { own: 150, ownKn: 10, course: 130, speed: 9.5, range: 2300, gyro: [354, 355, 356, 357, 358, 359], fire: [0, 8, 16, 24, 32, 40], zig: 180 },
  a3: { own: 340, ownKn: 11, course: 180, range: 3200, gyro: 195, meant: 184, at: 180, fire: [0, 8, 16, 24] },
  a4: { own: 320, ownKn: 4, course: 90, speed: 10, range: 1800, gyro: [15, 12, 9, 0], fire: [0, 9, 17, 65], hits: [75, 83] },
};

{ // ---- 2156 I. BANG, submerged, on the starboard side of the convoy. Her sketch (scan p. 18) is to scale: 1,800, 3,000 and 4,000 yards in one line
  const r = REC.a1, boat = track([0, 0], 0, [[-400, 70, r.ownKn], [-66, r.own, r.ownKn, 0, 60], [56, r.own - 140, 3, 0, 165], [232, r.own - 110, 7, 0, 190]]);
  const legs = (turn = 0, t = 175) => [[-400, r.course, r.speed], [t, r.course + turn, r.speed, 0, 90]], S = point(boat(8), BOW, 0), A = placeTarget(S, r.own + 13, r.course, r.speed, r.ak[0] - 45, 8, r.hits[0]);
  const ak1 = track(A.p, 8, [[-400, r.course, r.speed], [r.hits[0] + 3, r.course + 14, 0, 0, 150]]), a0 = ak1(0), A0 = [a0.x, a0.z], line = brg([0, 0], A0);
  const S6 = point(boat(53), BOW, 0), O = placeTarget(S6, r.own + 344 - 360, r.course, r.speed, r.ao, 53, r.hits[2]), ao = track(O.p, 53, legs(-35)), o0 = ao(0), O0 = [o0.x, o0.z];
  const inLine = yd => go([0, 0], line, yd * YD), P2 = inLine(r.ak[1]), P3 = inLine(r.ak[2]), beside = (p, q) => [p[0] + q[0] - A0[0], p[1] + q[1] - A0[1]], back = (yd, side = 0) => go(go(A0, r.course + 180, yd * YD), 250, side * YD);
  const at = (p, l = legs(-35)) => track(p, 0, l);
  // the destroyer she fired at: abreast at 1,800 yards, away to a 150-degree angle on the bow by the fourth torpedo, then round to where the report has her at 2300 and 2303
  const d0 = track(inLine(r.dd), 0, [[-400, r.course, r.speed], [8, line + 30, 13, 0, 24]]), seen = (t, rel, yd) => { const b = boat(t); return [t, ...go([b.x, b.z], b.h + rel, yd * YD)]; }, D = [];
  for (let t = -400; t <= 90; t += 14) { const p = d0(t); D.push([t, p.x, p.z]); }
  const over = boat(534), yd = (e, n) => [e * YD, -n * YD];
  const dd = through([...D, [130, ...yd(2090, -760)], [178, ...yd(1500, -1190)], seen(228, 200, 1500), seen(279, 222, 1430), seen(330, 249, 1370), seen(381, 275, 1290), seen(436, 300, 1200), [534, over.x, over.z], [620, ...go([over.x, over.z], 95, 1050 * YD)]]);
  ACTS.first = { boat, own: r.own, line, spacing: dist(A0, O0) / YD, axis: brg(A0, O0), ships: [
      { id: 'ak1', kind: 'coaster', at: ak1, hits: [[r.hits[0], 105], [r.hits[1], -45]], fate: d => { const w = [-9 * smooth(d / 900), -3.6 * smooth(d / 700), 3 * smooth(d / 200)]; return [w, w]; } },
      { id: 'ao', kind: 'bigtanker', at: ao, hits: [[r.hits[2], -40]], fate: 'unknown' },
      { id: 'ak2', kind: 'maru', at: at(P2) }, { id: 'ak3', kind: 'maru', at: at(P3) }, { id: 'ak4', kind: 'maru', at: at(beside(O0, P2)) }, { id: 'ak5', kind: 'maru', at: at(beside(O0, P3)) },
      { id: 'ak6', kind: 'maru', at: at(back(2900)) }, { id: 'ak7', kind: 'maru', at: at(back(4200)) },
      { id: 'dd', kind: 'destroyer', at: dd }, { id: 'dd2', kind: 'destroyer', at: track(go(P2, 180, 850 * YD), 0, [[-400, 270, 12], [-190, 90, 12, 0, 60], [15, 168, 13, 0, 50]]) }, { id: 'dd3', kind: 'destroyer', at: track(back(3600, 850), 0, [[-400, r.course, r.speed], [150, 215, 15, 0, 60]]) }],
    torps: [torpMiss(boat, BOW, 0, r.own + 14.7), torpHit(boat, BOW, 8, r.hits[0], ak1, 105, 1, 20), torpHit(boat, BOW, 16, r.hits[1], ak1, -45, 1, 20), torpMiss(boat, BOW, 24, r.own + 13, 4000), torpMiss(boat, BOW, 45, r.own - 15), torpHit(boat, BOW, 53, r.hits[2], ao, -40, 1, 28.5)] };
}
{ // ---- 0253 and 0256 I. BANG, on the surface, astern of Nittatsu Maru: six from the bow, a turn to the left, four from the stern
  const r = REC.a2, q = REC.a3, boat = track([0, 0], 0, [[-400, 128, 17], [-110, r.own, r.ownKn, 0, 60], [44, q.own, q.ownKn, 0, 132]]);
  const nit = track(go([0, 0], 150, r.range * YD), 0, [[-400, r.course, r.speed], [4, r.zig, r.speed, 0, 75]]), E = [];
  for (let t = -400, i = 0; t <= 520; t += 115, i++) { const n = nit(t), a = go([n.x, n.z], n.h, 1500 * YD); E.push([t, ...go(a, n.h + 90, (i % 2 ? 1 : -1) * 550 * YD)]); }
  ACTS.second = { boat, own: r.own, ships: [{ id: 'nit', kind: 'tanker', at: nit }, { id: 'haru', kind: 'destroyer', at: through(E) }],
    torps: [...r.fire.map((t, i) => torpMiss(boat, BOW, t, r.own + r.gyro[i], 4200)), ...q.fire.map(t => torpMiss(boat, STERN, q.at + t, q.own + q.gyro - 360, 4200))] };
}
{ // ---- 0418 I. BANG, on the surface, ahead of Nittatsu Maru, swinging with her
  const r = REC.a4, boat = track([0, 0], 0, [[-400, 296, 3], [-170, r.own, r.ownKn, 0, 150], [16, r.own + 20, r.ownKn, 0, 44], [84, r.own - 150, 9, 0, 110], [330, r.own - 165, 18, 0, 60]]);
  const S = point(boat(9), BOW, 0), A = placeTarget(S, r.own + 12, r.course, r.speed, r.range - 30, 9, r.hits[0]), nit = track(A.p, 9, [[-400, 128, r.speed], [-262, r.course, r.speed, 0, 50], [r.hits[0] + 1, r.course + 6, 0, 0, 60]]), W = nit(200), w = (b, yd) => go([W.x, W.z], b, yd * YD), n = t => { const p = nit(t); return [p.x, p.z]; };
  const E = [[-400, ...go(n(-400), 300, 4500)], [-250, ...go(n(-250), 262, 4500)], [-100, ...go(n(-100), 292, 4500)], [40, ...go(n(40), 262, 4500)], [130, ...w(292, 1000)], [185, ...w(340, 700)], [238, ...w(20, 560)], [290, ...w(80, 260)], [345, ...w(170, 170)], [430, ...w(215, 480)], [520, ...w(130, 900)], [600, ...w(120, 1900)]];
  // BANG saw her break in half; the ship's log has the hull upright some two minutes after the hits and gone three minutes later; BANG saw some 50 feet of the stern
  const fate = d => { const k = smooth((d - 6) / 60), v = smooth((d - 20) / 100); return [[-16 * k - 44 * v - 47 * smooth((d - 120) / 110) - 80 * smooth((d - 235) / 60), -84 * v - 6 * k * (1 - v), 8 * k], [-12 * k - 190 * smooth((d - 26) / 78), 24 * k + 30 * smooth((d - 40) / 60), -9 * k]]; };
  ACTS.third = { boat, own: r.own, W, ships: [{ id: 'nit', kind: 'tanker', at: nit, hits: [[r.hits[0], 38], [r.hits[1], -52]], fate }, { id: 'haru', kind: 'destroyer', at: through(E) }],
    torps: [torpMiss(boat, BOW, 0, r.own + 15, 3600), torpHit(boat, BOW, 9, r.hits[0], nit, 38, 1, 25), torpHit(boat, BOW, 17, r.hits[1], nit, -52, 1, 25), torpMiss(boat, BOW, 65, boat(65).h, 3600)] };
}
