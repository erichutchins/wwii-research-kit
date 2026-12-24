// Where every ship is at each second. No drawing here; the frames are engine/maths.js's.
// The recorded places are the two ships' when they were hit, in Task Group 60.9's diary (NARA 139907458, p. 19): REGENT LION at
// 35-56.5 N 5-46.5 W at 1055, the origin, and MICHAEL J. STONE at 35-56 N 5-46.5 W. With the convoy's course, 079, and its speed
// that puts STONE about 990 yards to the right of REGENT LION's line and 1,400 yards astern: the next column, two ships back at
// 700 yards. That spacing is what the rest of the convoy is drawn at. Everything else here is ours, made to fit the diaries' words.
const FT = 60 * 6076.12, AT = (lat, lon, o = [35.9417, -5.775]) => [(lon - o[1]) * FT * Math.cos(o[0] * RAD), -(lat - o[0]) * FT];
const C = 79, V = 9 * KN, U = dir(C), R = [-U[1], U[0]];                          // along the convoy's course, and to its right
const P = (a, b) => [U[0] * a + R[0] * b, U[1] * a + R[1] * b], ROW = 2100, COL = 3000;
const LAND = o => [['strait', 36.0, -5.6], ['rock', 36.13, -5.3525]].map(([id, lat, lon]) => { const p = AT(lat, lon, o); return { id, kind: id, at: () => ({ x: p[0], z: p[1], h: 90, kn: 0, turn: 0 }), air: () => [0, 0, 0, 0] }; });
const HERE = () => ({ x: 0, z: 0, h: C, kn: 0, turn: 0 });
// a ship hit aft: down by the stern, by so many feet and degrees, over so many seconds, and staying afloat
const settle = (y, p, r, over) => d => { const k = smooth(d / over); return [[-y * k, p * k, r * k], [-y * k, p * k, r * k]]; };
// from a place along and across the convoy to a ship's path, her heading the way she moves
const steer = f => { const q = t => { const [a, b] = f(t); return P(a, b); }, h = t => brg(q(t - 1), q(t + 1)); return t => { const p = q(t); return { x: p[0], z: p[1], h: h(t), kn: dist(q(t - 1), q(t + 1)) / 2 / KN, turn: ((h(t + 1) - h(t - 1) + 540) % 360 - 180) / 2 }; }; };
{ // ---- 1055. t = 0 is the first hit; STONE's is put at 1059, between the diaries' 1055 and 1105
  const stop = t => t < 0 ? V * t : V * 95 * (1 - Math.exp(-t / 95)), SLOT = [-2 * ROW, COL], T2 = 240;             // she loses way
  const slow = t => t < T2 ? V * t : V * T2 + (t - T2) * 4 * KN + (V - 4 * KN) * 70 * (1 - Math.exp(-(t - T2) / 70));
  // the ships astern of each go round her on the left, and come back
  const round = (a, hurt, t, from) => -430 * Math.exp(-Math.pow((a - hurt) / 1500, 2)) * smooth((t - from) / 50);
  const ships = []; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 - .5;
  for (let c = 0; c < 4; c++) for (let r = 0; r < (c < 2 ? 22 : 21); r++) {
    const a0 = (11 - r) * ROW + (c % 2 ? 0 : 0), da = rnd() * 260, db = rnd() * 190, k = Math.floor((rnd() + .5) * 100); if (c === 0 && r === 11 || c === 1 && r === 13) continue;
    ships.push({ id: String.fromCharCode(97 + k % 26) + 'c'.repeat(k % 5) + c + '-' + r, kind: k % 5 === 0 ? 'tank' : 'liberty', at: steer(t => { const a = a0 + da + V * t; return [a, c * COL + db + (c === 0 && r > 11 ? round(a, stop(t), t, 20) : c === 1 && r > 13 ? round(a, SLOT[0] + slow(t), t, T2 + 20) : 0)]; }) });
  }
  const way = (...q) => through(q.map(([t, a, b]) => [t, ...P(a, b)]));
  ACTS.hit = { boat: HERE, torps: [], T2, ships: [
    { id: 'rl', kind: 'lion', at: steer(t => [stop(t), 0]), hits: [[0, -120]], fate: settle(3, 1.9, 1.5, 300) },
    { id: 'ms', kind: 'liberty', at: steer(t => [SLOT[0] + slow(t), COL]), hits: [[T2, -108]], fate: settle(2.4, 1.2, 1.2, 240) },
    { id: 'rob', kind: 'de', at: way([-400, 1700, -4300], [-250, 4600, -4500], [-90, 7000, -4500], [0, 7300, -3500], [60, 6100, -2500], [120, 4300, -1900], [180, 2350, -1550], [240, 500, -1500], [300, -1300, -1650], [380, -3700, -1700], [470, -6400, -1500]) },
    { id: 'kea', kind: 'dd', at: steer(t => [30000 + V * t, 4500 + 900 * Math.sin(t / 130)]) },
    { id: 'sol', kind: 'de', at: steer(t => [13000 + V * t, 3 * COL + 4200 + 500 * Math.sin(t / 110)]) },
    { id: 'knx', kind: 'de', at: track(P(-7000, 3 * COL + 6900), 0, [[-400, 79, 10], [270, 335, 17, 0, 90]]) },
    { id: 'fow', kind: 'de', at: steer(t => [-10 * ROW - 3400 + V * t * 1.05, 3600 + 800 * Math.sin(t / 120)]) },
    ...ships, ...LAND()] };
}
const LION = (d = 1e5) => ({ id: 'rl', kind: 'lion', at: () => ({ x: 0, z: 0, h: 74, kn: 0, turn: 0 }), hits: [[-d, -120]] });
{ // ---- 1145. The convoy is seven miles on. t = 0 is FRANCIS M. ROBINSON's second pattern
  const way = (...q) => through(q);
  ACTS.search = { boat: HERE, torps: [], ships: [
    { ...LION(), fate: settle(5, 2.4, 2, 1) },
    { id: 'rob', kind: 'de', at: way([-260, 4300, 5200], [-130, 2300, 3300], [0, -300, 2300], [90, -2000, 2350], [190, -3500, 1500], [300, -2700, 300], [400, -1300, 1200], [480, -480, 2230], [560, 700, 3100], [700, 2600, 3300]) },
    { id: 'knx', kind: 'de', at: track([5200, -1500], 0, [[-400, 250, 12], [180, 170, 12, 0, 100]]) },
    { id: 'sol', kind: 'de', at: way([-300, 7200, 3400], [0, 5600, 700], [200, 4200, -600], [400, 2200, -200], [500, 1300, 900], [600, 200, 1900], [700, -900, 2700]) },
    { id: 'fow', kind: 'de', at: track([-5200, 3000], 0, [[-400, 20, 11], [250, 95, 11, 0, 120]]) },
    ...LAND()] };
}
{ // ---- 1310. MICHAEL J. STONE off Tarifa Point: the origin is two miles south of it. t = 0 is 1310
  const o = [35.967, -5.61], ms = track([0, 0], 0, [[-400, 66, 4.5]]);
  ACTS.tarifa = { boat: HERE, torps: [], o, ships: [
    { id: 'ms', kind: 'liberty', at: ms, hits: [[-9000, -108]], fate: settle(4, 1.5, 1.6, 1) },
    { id: 'sol', kind: 'de', at: through([[-400, 3900, 1500], [-200, 3700, -400], [-60, 3000, -1700], [60, 1700, -2700], [200, 400, -2700], [400, -900, -1300]]) },
    { id: 'kea', kind: 'dd', at: track([1250, -1500], 0, [[-400, 66, 5]]) }, ...LAND(o)] };
}
{ // ---- 1525. The tug's lines are on the tanker's bow; FRANCIS M. ROBINSON lies on her starboard quarter
  const h = 74, u = dir(h), at = (f, s) => ({ x: u[0] * f - u[1] * s, z: u[1] * f + u[0] * s, h, kn: 0, turn: 0 });
  ACTS.tanker = { boat: HERE, torps: [], ships: [
    { ...LION(), fate: settle(7.5, 3.2, 2.5, 1) },
    { id: 'rob', kind: 'de', at: () => at(-62, 28.5 + 18.4 + 5) }, { id: 'tug', kind: 'tug', at: () => at(395, 0) },
    { id: 'fow', kind: 'de', at: track([-3800, -2600], 0, [[-400, 60, 12], [150, 140, 12, 0, 120]]) },
    ...LAND()] };
}
{ // ---- 1545. Into Gibraltar Bay. The origin is off the harbour; where STONE anchored isn't recorded. t = 0 is 1545
  const o = [36.124, -5.376];
  ACTS.bay = { boat: HERE, torps: [], o, ships: [
    { id: 'ms', kind: 'liberty', at: track([0, 0], 0, [[-400, 24, 5], [30, 24, 3, 0, 200]]), hits: [[-17000, -108]], fate: settle(4.5, 1.7, 1.8, 1) },
    { id: 'sol', kind: 'de', at: track([350, -1500], 0, [[-400, 20, 6], [60, 20, 4, 0, 160]]) }, ...LAND(o)] };
}
