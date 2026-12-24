// Where every ship, boat and torpedo is at each second of the five attacks. No drawing here; the frames are engine/maths.js's.
//
// REC holds what the three patrol reports give. The rest is worked out from it: the one place for each target that puts her at
// the recorded range when the boat fired and under the torpedoes, on the recorded track, when they were seen to hit.
const REC = {
  tinosa2: { course: 300, speed: 8, range: 1600, track: 105, gyro: 11, hit: 67, range2: 1500, track2: 92, fire2: 36, hit2: 97, farHit: 156 },
  parche2: { own: [286, 289], ownKn: 15, course: 30, speed: 9.5, range: 1850, range2: 2250, gyro: [2.5, 2.5, 3, 3, 6, 8], every: 8 },
  parche3: { own: 90, ownKn: 15, course: 20, speed: 9, range: 1675, gyro: [354, 354, 353, 351], fire: [0, 8, 16, 26] },
  bang5: { own: 340, ownKn: .5, course: 65, speed: 7.8, ranges: [3400, 4200, 5500, 6200], gyro: [169, 169, 170, 171], fire: [0, 8, 16, 25], hits: [165, 135, 141] },
  tinosa3: { track: 103, gyro: 171, range: 3200, run: 3250, speed: 10.5, every: 9, hit: 146, gone: 211 },
};

{ // ---- 0009-16 I. TINOSA, submerged, on the convoy's starboard side
  const r = REC.tinosa2, C = r.course + 180 + r.track - 360, own = C - r.gyro;
  const boat = track([0, 0], 0, [[-400, own, 2.5], [22, own + 22, 2.5, 0, 16], [175, own + 150, 4, 1, 120]]);
  const S = point(boat(0), BOW, 0), A = placeTarget(S, C, r.course, r.speed, r.range, 0, r.hit), a = track(A.p, 0, [[-400, r.course, r.speed], [r.hit + 2, r.course + 8, 1.5, 0, 60]]);
  const C2 = r.course + 180 + r.track2 - 360, S2 = point(boat(r.fire2), BOW, 0), B = placeTarget(S2, C2, r.course, r.speed, r.range2, r.fire2, r.hit2), b = track(B.p, r.fire2, [[-400, r.course, r.speed], [r.hit2 + 4, r.course - 25, 5, 0, 90]]);
  // the far column: the torpedo that ran on past the second target hit a ship there at 0011-52
  const k2 = torpHit(boat, BOW, r.fire2, r.hit2, b, 10, 1, 29), cFar = k2.c + 4, D = placeFar(); function placeFar() { const v = 46.3 * KN, S3 = point(boat(47), BOW, 0), H = go(S3, cFar, v * (r.farHit - 47)); return go(H, r.course, -r.speed * KN * r.farHit); }
  const d = track(D, 0, [[-400, r.course, r.speed], [r.farHit, r.course, 0, 0, 50]]);
  const gap = dist(A.p, go(B.p, r.course, -r.fire2 * r.speed * KN));               // between the two ships of the near column at t=0
  const others = [[D, gap], [D, -gap], [A.p, -2 * gap]].map(([p, g]) => track(go(p, r.course, g), 0, [[-400, r.course, r.speed], [150, r.course - 40, 9.5, 0, 60]]));
  const e1 = track(go(go(A.p, r.course, -9000), 30, 1200), 0, [[-400, r.course, 10], [75, 20, 16, 0, 50], [170, 40, 16, 0, 40]]), e2 = track(go(go(A.p, r.course, 3400), 30, 2800), 0, [[-400, r.course, 9], [80, 110, 15, 0, 60]]);
  ACTS.tinosa2 = { boat, own, C, ships: [
      { id: 'toyohi', kind: 'maru', at: a, hits: [[r.hit, 25], [78, 165]], fate: 'fast' }, { id: 'ak', kind: 'maru', at: b, hits: [[r.hit2, 10]], fate: 'hurt' }, { id: 'far', kind: 'maru', at: d, hits: [[r.farHit, 0]], fate: 'fire' },
      ...others.map((at, i) => ({ id: 'm' + i, kind: 'maru', at })), { id: 'e1', kind: 'escort', at: e1 }, { id: 'e2', kind: 'escort', at: e2 }],
    torps: [torpHit(boat, BOW, 0, r.hit, a, 25, 1, 29), torpHit(boat, BOW, 11, 78, a, 165, 1, 20), torpMiss(boat, BOW, 22, C + 5), k2, { ...torpMiss(boat, BOW, 47, cFar), end: r.farHit, th: r.farHit }, torpMiss(boat, BOW, 58, C2 - 5)], gap, B, A };
}
{ // ---- 0106 I. PARCHE, on the surface, across the head of the column to its starboard bow
  const r = REC.parche2, own = 287, boat = track([0, 0], 0, [[-400, 180, 15], [-250, own, 15, 0, 130], [30, own - 14, 13, 0, 22], [66, own + .5, 13, 0, 24], [112, own - 75, 17, 0, 60]]);
  const C = own + 2.75, v = 46.3 * KN, S = point(boat(8), BOW, 0); let run = r.range * YD; for (let i = 0; i < 8; i++) run = placeTarget(S, C, r.course, r.speed, r.range, 8, 8 + run / v).run;
  const h1 = 8 + run / v, A = placeTarget(S, C, r.course, r.speed, r.range, 8, h1), a = track(A.p, 8, [[-400, r.course, r.speed], [h1 + 2, r.course, 0, 0, 80]]);
  const f2 = 100, S2 = point(boat(f2), BOW, 0), C2 = boat(f2).h + 7; let run2 = r.range2 * YD; for (let i = 0; i < 8; i++) run2 = placeTarget(S2, C2, r.course, r.speed, r.range2, f2, f2 + run2 / v).run;
  const h2 = f2 + run2 / v, B = placeTarget(S2, C2, r.course, r.speed, r.range2, f2, h2), b = track(B.p, f2, [[-400, r.course, r.speed], [h2 + 2, r.course - 6, 0, 0, 100]]);
  const b0 = b(0), a0 = a(0), gap = dist([a0.x, a0.z], [b0.x, b0.z]), third = track(go([b0.x, b0.z], r.course, -gap * .8), 0, [[-400, r.course, r.speed], [90, r.course - 45, 10.5, 0, 60], [170, r.course + 30, 10.5, 0, 70]]);
  const e1 = track(go([a0.x, a0.z], 300, 6500), 0, [[-400, r.course, 12], [95, 90, 16, 0, 70]]);
  ACTS.parche2 = { boat, own, C, gap, h1, h2, A, B, ships: [
      { id: 'first', kind: 'maru', at: a, hits: [[h1, -30], [h1 + 8, 0], [h1 + 16, 45]], fate: 'break' }, { id: 'second', kind: 'maru', at: b, hits: [[h2, -45], [h2 + 8, -70]], fate: 'stern' }, { id: 'third', kind: 'maru', at: third }, { id: 'e1', kind: 'escort', at: e1 }],
    torps: [torpMiss(boat, BOW, 0, C + 1.2), torpHit(boat, BOW, 8, h1, a, -30, 1, 29), torpHit(boat, BOW, 16, h1 + 8, a, 0, 1, 29), torpHit(boat, BOW, 24, h1 + 16, a, 45, 1, 29), torpHit(boat, BOW, f2, h2, b, -45, 1, 29), torpHit(boat, BOW, f2 + 8, h2 + 8, b, -70, 1, 29)] };
}
{ // ---- 0127 I. PARCHE again, on the third ship's port side
  const r = REC.parche3, v = 46.3 * KN, boat = track([0, 0], 0, [[-400, 60, 15], [-130, 90, 15, 0, 60], [34, -10, 17, 1, 90]]), C = 90 - 6, S = point(boat(8), BOW, 0);
  let run = r.range * YD; for (let i = 0; i < 8; i++) run = placeTarget(S, C, r.course, r.speed, r.range, 8, 8 + run / v).run;
  const h = 8 + run / v, A = placeTarget(S, C, r.course, r.speed, r.range, 8, h), a = track(A.p, 8, [[-400, r.course, r.speed], [h + 2, r.course + 12, 0, 0, 120]]), a0 = a(0);
  const e1 = track(go([a0.x, a0.z], 75, 15000), 0, [[-400, 255, 16]]), o = track(go([a0.x, a0.z], 45, 5200), 0, [[-400, 60, 10]]);
  ACTS.parche3 = { boat, own: 90, C, h1: h, A, ships: [{ id: 'third', kind: 'maru', at: a, hits: [[h, 0], [h + 8, -120]], fate: 'list' }, { id: 'o', kind: 'maru', at: o }, { id: 'e1', kind: 'escort', at: e1 }],
    torps: [torpMiss(boat, BOW, 0, C + 3.4), torpHit(boat, BOW, 8, h, a, 0, -1, 29), torpHit(boat, BOW, 16, h + 8, a, -120, -1, 29), torpMiss(boat, BOW, 26, C - 6)] };
}
{ // ---- 0232 I. BANG, lying stopped, stern to the four ships in line
  const r = REC.bang5, boat = track([0, 0], 0, [[-400, r.own, .5], [30, r.own - 95, 18, 0, 80]]), C = r.own + 169 - 360;
  const S = point(boat(8), STERN, 0), A = placeTarget(S, C, r.course, r.speed, r.ranges[0], 8, r.hits[1]), a = track(A.p, 8, [[-400, r.course, r.speed], [r.hits[1] + 3, r.course, 0, 0, 90]]), a0 = a(0), line = brg([0, 0], [a0.x, a0.z]);
  const on = (yd, legs) => track(go([0, 0], line, yd * YD), 0, legs), d1 = on(r.ranges[1], [[-400, r.course, r.speed], [r.hits[0] + 3, r.course + 20, 2, 0, 60]]), d2 = on(r.ranges[2], [[-400, r.course, r.speed], [150, r.course - 70, 15, 0, 60]]), m2 = on(r.ranges[3], [[-400, r.course, r.speed], [160, r.course + 60, 9.5, 0, 90]]);
  ACTS.bang5 = { boat, own: r.own, C, line, A, ships: [{ id: 'taiyoku', kind: 'maru', at: a, hits: [[r.hits[1], 25], [r.hits[2], -50]], fate: 'blaze' }, { id: 'd1', kind: 'escort', at: d1, hits: [[r.hits[0], -20]], fate: 'unknown' }, { id: 'd2', kind: 'escort', at: d2 }, { id: 'm2', kind: 'maru', at: m2 }],
    torps: [torpHit(boat, STERN, 0, r.hits[0], d1, -20, -1, 15), torpHit(boat, STERN, 8, r.hits[1], a, 25, -1, 29), torpHit(boat, STERN, 16, r.hits[2], a, -50, -1, 29), torpMiss(boat, STERN, 25, C + 2.4)] };
}
{ // ---- 0349-31 I. TINOSA, stopped on the surface, stern tubes, the moon almost down behind the target
  const r = REC.tinosa3, course = 0, C = course + 180 + r.track, own = C - r.gyro, boat = track([0, 0], 0, [[-400, own + 70, 15], [-310, own, 4, 0, 90], [-150, own, 0, 0, 60], [215, own, 19, 0, 60]]);
  const S = point(boat(9), STERN, 0), A = placeTarget(S, C, course, r.speed, r.range, 9, r.hit), a = track(A.p, 9, [[-400, course, r.speed], [r.hit + 20, course, 0, 0, 50]]), a0 = a(0);
  const o = track(go([a0.x, a0.z], 235, 5400), 0, [[-400, course, r.speed]]), e = track(go([a0.x, a0.z], 330, 7500), 0, [[-400, course, 11]]);
  ACTS.tinosa3 = { boat, own, C, A, ships: [{ id: 'shoryu', kind: 'maru', at: a, hits: [[r.hit, -25], [r.hit + 9, 30], [r.hit + 18, 150]], fate: 'gone' }, { id: 'o', kind: 'maru', at: o }, { id: 'e', kind: 'escort', at: e }],
    torps: [torpMiss(boat, STERN, 0, C - 3.5), torpHit(boat, STERN, 9, r.hit, a, -25, 1, 29), torpHit(boat, STERN, 18, r.hit + 9, a, 30, 1, 29), torpHit(boat, STERN, 27, r.hit + 18, a, 150, 1, 23)] };
}
