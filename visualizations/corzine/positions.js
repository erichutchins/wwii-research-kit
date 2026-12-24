// Where the aircraft, the raft and BANG are at each second. No drawing here; the frames are engine/maths.js's.
// The one recorded place is the raft's: 24-22 N, 124-30 E (Commander Carrier Division 22's diary, NARA 633449168, p. 20). It is the
// origin of every part. No report gives a course, a height or a track for anything here: all paths are ours, made to fit the times.
const AT = (lat, lon) => [(lon - 124.5) * 60 * 6076.12 * Math.cos(24.3667 * RAD), -(lat - 24.3667) * 60 * 6076.12];   // degrees to feet from the raft
// an aircraft from where she is at each second, f(t) = [x, height, z]: her heading, speed, climb and bank follow from it
function fly(f) {
  const c = t => { const a = f(t - .5), b = f(t + .5); return brg([a[0], a[2]], [b[0], b[2]]); }, turn = t => ((c(t + 1) - c(t - 1) + 540) % 360 - 180) / 2, kn = t => { const a = f(t - .5), b = f(t + .5); return Math.hypot(b[0] - a[0], b[2] - a[2]) / KN; };
  return { at: t => { const p = f(t); return { x: p[0], z: p[2], h: c(t), kn: kn(t), turn: turn(t) }; }, air: t => { const v = Math.max(60, kn(t) * KN), up = f(t + .5)[1] - f(t - .5)[1]; return [f(t)[1], Math.atan(up / v) / RAD + 2, Math.atan(turn(t) * RAD * v / 32.2) / RAD]; } };
}
// round a place, anticlockwise from above, so that the pilot looks down to his left. b0 = bearing from the middle at t = 0
const ring = (mid, r, kn, b0, y) => { const w = kn * KN / r / RAD; return t => { const m = mid(t), p = go([m.x, m.z], b0 - w * t, r); return [p[0], y + 14 * Math.sin(t / 19 + b0), p[1]]; }; };
const PROP = (t, F) => [[0, 0, 0], [0, 0, F * 1300 % 360]], STILL = () => [[0, 0, 0], [0, 0, 37]];
const RAFT = (id, kind, h, seen, x = 0, z = 0) => ({ id, kind, floats: true, seen, at: t => ({ x, z, h: h + 9 * Math.sin(t / 47), kn: 0, turn: 0 }) });
{ // ---- 21 April. t = 0 is the landing, put at 1725: he was reported in his raft at 1730
  const way = track([0, 0], 0, [[-400, 85, 160], [-84, 8, 112, 0, 52], [-30, 8, 82, 0, 28], [0, 8, 0, 0, 6]]), e = way(12), P = t => { const p = way(t); return { ...p, x: p.x - e.x - 46, z: p.z - e.z + 10 }; };
  const high = t => t < -80 ? mix(1500, 420, smooth((t + 400) / 320)) : 2.2 + 417.8 * Math.pow(clamp(-t / 80, 0, 1), 1.35), sink = t => smooth((t - 40) / 44);
  const c = { id: 'c', kind: 'hellcat', at: P, seen: t => t < 92, parts: (t, F) => t < 0 ? PROP(t, F) : STILL(),
    air: t => t < 0 ? [high(t), mix(-1.5, 5, smooth((t + 22) / 18)), Math.atan(P(t).turn * RAD * P(t).kn * KN / 32.2) / RAD, 0] : [2.2 - 1.1 * smooth(t / 8) - 52 * sink(t) * sink(t), mix(5, -4, smooth(t / 3.5)) - 62 * sink(t), 5 * sink(t), 1 - sink(t)] };
  const g0 = P(-90), gv = dir(85), ghost = t => t < -90 ? P(t) : { x: g0.x + gv[0] * g0.kn * KN * (t + 90), z: g0.z + gv[1] * g0.kn * KN * (t + 90) };
  const mate = (id, aft, side, up, r, kn, b0, y, from, over) => {
    const R = ring(() => ({ x: 0, z: 0 }), r, kn, b0, y), w = kn * KN / r / RAD, out = 104; let td = 1128; while (Math.abs(((b0 - w * td - 90 - out) % 360 + 540) % 360 - 180) > .3) td += .05;   // they leave for the carrier, east by south, as their circle brings them round to it
    const d = R(td), u = dir(out), f = t => { if (t > td) { const k = kn * KN * (t - td); return [d[0] + u[0] * k, y + 5 * (t - td), d[2] + u[1] * k]; } const g = ghost(t), a = [g.x - gv[0] * aft - gv[1] * side, high(Math.min(t, -90)) + up, g.z - gv[1] * aft + gv[0] * side], b = R(t), k = smooth((t - from) / over); return k <= 0 ? a : k >= 1 ? b : a.map((v, i) => mix(v, b[i], k)); };
    return { id, kind: 'hellcat', parts: PROP, ...fly(f) };
  };
  ACTS.down = { boat: t => ({ x: 0, z: 0, h: 0, kn: 0, turn: 0 }), ships: [c, mate('w1', 170, 130, 70, 1700, 130, 230, 340, -90, 90), mate('w2', 280, -160, 110, 2050, 138, 10, 440, -60, 50), mate('w3', 430, 70, 150, 1850, 132, 230, 540, -90, 90),
    RAFT('raft', 'raft', 205, t => t > 22), { id: 'isle', kind: 'ishigaki', at: t => { const p = AT(24.47, 124.21); return { x: p[0], z: p[1], h: 90, kn: 0, turn: 0 }; }, air: () => [0, 0, 0, 0] }], torps: [] };
}
{ // ---- 2330. BANG reaches the place she was sent to, southeast of Ishigaki. How far that was from the raft isn't recorded
  const p = go([0, 0], 212, 10 * 6076);
  ACTS.night = { boat: track(p, 0, [[-400, 78, 18], [40, 96, 11, 0, 160]]), ships: [RAFT('raft', 'nightraft', 235)], torps: [] };
}
{ // ---- 0500, 22 April. The flashes are put where the two islands were
  const p = go([0, 0], 205, 13 * 6076);
  ACTS.early = { boat: track(p, 0, [[-400, 330, 9]]), ships: [RAFT('raft', 'nightraft', 235)], torps: [] };
}
{ // ---- 0715 to 0741. t = 0 is 0715; he is aboard at 0737, 1,320 seconds on. She comes from the southwest, with the wind on the other side of her
  const T = 1320, h = 30, u = dir(h), ahead = 84, side = 14.5, p = [-u[0] * ahead + u[1] * side, -u[1] * ahead - u[0] * side];
  const boat = track(p, T, [[-400, 22, 18], [985, h, 8, 0, 90], [1110, h, 3, 0, 90], [1215, h, 0, 0, 80], [1470, h, 12, 0, 120]]), over = t => boat(clamp(t, -399, 1290)), here = () => ({ x: 0, z: 0 });
  const cap = (id, mid, r, kn, b0, y) => ({ id, kind: 'hellcat', parts: PROP, ...fly(ring(mid, r, kn, b0, y)) });
  ACTS.rescue = { boat, T, ships: [cap('f1', here, 1900, 135, 40, 480), cap('f2', here, 2300, 142, 215, 640), cap('f3', over, 1900, 145, 120, 420), cap('f4', over, 2200, 150, 290, 560),
    RAFT('raft', 'raft', 212, t => t < T), RAFT('empty', 'emptyraft', 212, t => t >= T, -u[0] * 42 - u[1] * 4, -u[1] * 42 + u[0] * 4), { id: 'hands', kind: 'hands', rides: 'boat', at: boat, seen: t => t > 1090 && t < T }, { id: 'round', kind: 'round', rides: 'boat', at: boat, seen: t => t >= T }, { id: 'aboard', kind: 'aboard', rides: 'boat', at: boat, seen: t => t >= T }], torps: [] };
}
