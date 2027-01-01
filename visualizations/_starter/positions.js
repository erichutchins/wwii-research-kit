// Where every ship, boat and torpedo is at each second. No drawing here; the frames are engine/maths.js's.
// REC holds what the attack sheet gives, one line for each attack. The rest is worked out from it.
// TODO: every number below is made up so that the page runs. Replace them all.
const REC = {
  first: { own: 90, ownKn: 3, course: 0, speed: 9, range: 1800, gyro: 0, fire: [0, 8, 16], hits: [76, 84] },
};

{ // ---- TODO: the time, the boat, and where she lay from the convoy
  const r = REC.first, C = r.own + r.gyro;                                       // the torpedoes' course
  const boat = track([0, 0], 0, [[-400, r.own, r.ownKn], [30, r.own + 60, r.ownKn, 0, 60]]);
  // the target goes where she is at the recorded range at firing and under the torpedo when it hit
  const S = point(boat(0), BOW, 0), A = placeTarget(S, C, r.course, r.speed, r.range, 0, r.hits[0]);
  const target = track(A.p, 0, [[-400, r.course, r.speed], [r.hits[0] + 2, r.course + 10, 0, 0, 90]]);
  const astern = track(go(A.p, r.course + 180, 2400), 0, [[-400, r.course, r.speed], [120, r.course - 40, 10, 0, 60]]);
  const escort = track(go(A.p, r.course + 60, 3600), 0, [[-400, r.course, 12], [100, 200, 16, 0, 60]]);
  ACTS.first = { boat, own: r.own, C, ships: [
      { id: 'target', kind: 'maru', at: target, hits: [[r.hits[0], 0], [r.hits[1], 60]], fate: 'fast' }, { id: 'astern', kind: 'maru', at: astern }, { id: 'e1', kind: 'escort', at: escort }],
    torps: [torpHit(boat, BOW, r.fire[0], r.hits[0], target, 0, -1, 29), torpHit(boat, BOW, r.fire[1], r.hits[1], target, 60, -1, 29), torpMiss(boat, BOW, r.fire[2], C + 3)] };
}
