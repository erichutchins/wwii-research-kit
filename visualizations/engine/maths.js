// The arithmetic every attack shares: courses, places, tracks, and a torpedo from a tube to a hull. No drawing here.
// World: feet, x east, y up, z south. Each attack has its own origin, the firing boat at her first torpedo, and its own
// clock, t = seconds from that torpedo. A ship's own frame: x forward, y up, z to starboard, origin amidships at the water.
const RAD = Math.PI / 180, YD = 3, KN = 6076.12 / 3600;
const smooth = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, mix = (a, b, f) => a + (b - a) * f, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const dir = c => [Math.sin(c * RAD), -Math.cos(c * RAD)];                         // a true course as [x, z]
const go = (p, c, d) => { const u = dir(c); return [p[0] + u[0] * d, p[1] + u[1] * d]; };
const brg = (a, b) => (Math.atan2(b[0] - a[0], -(b[1] - a[1])) / RAD + 360) % 360, dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

// a place for the target: S boat at firing, C torpedo course, tr seconds of run, th seconds from t=0 to the hit
function placeTarget(S, C, course, kn, rangeYd, tf, th) {
  const v = kn * KN; let lo = 500, hi = 30000;
  const at = R => go(go(S, C, R), course, -v * (th - tf));
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (dist(S, at(m)) < rangeYd * YD) lo = m; else hi = m; }
  return { p: at(lo), run: lo };                                                  // her place at tf
}
// a ship on straight legs with optional turns: legs = [[t, course, knots], ...]; turns are eased over `ease` seconds
function track(p0, t0, legs, ease = 40) {
  const cAt = t => { let c = legs[0][1]; for (let i = 1; i < legs.length; i++) { let d = legs[i][1] - legs[i - 1][1]; if (!legs[i][3]) d = ((d + 540) % 360) - 180; const e = legs[i][4] || ease; c += d * smooth((t - legs[i][0]) / e); } return c; };
  const sAt = t => { let s = legs[0][2]; for (let i = 1; i < legs.length; i++) s += (legs[i][2] - legs[i - 1][2]) * smooth((t - legs[i][0]) / (legs[i][4] || ease)); return s; };
  if (legs.length === 1) return t => { const p = go(p0, legs[0][1], (t - t0) * legs[0][2] * KN); return { x: p[0], z: p[1], h: legs[0][1], kn: legs[0][2], turn: 0 }; };
  const DT = 1, A = -400, N = 2400, X = new Float64Array(N + 1), Z = new Float64Array(N + 1); let x = 0, z = 0;
  for (let i = 0; i <= N; i++) { X[i] = x; Z[i] = z; const u = dir(cAt(A + i + .5)), s = sAt(A + i + .5) * KN; x += u[0] * s; z += u[1] * s; }
  const raw = t => { const f = clamp(t - A, 0, N - .001), i = Math.floor(f), k = f - i; return [mix(X[i], X[i + 1], k), mix(Z[i], Z[i + 1], k)]; }, o = raw(t0);
  return t => { const p = raw(t); return { x: p[0] - o[0] + p0[0], z: p[1] - o[1] + p0[1], h: cAt(t), kn: sAt(t), turn: (cAt(t + 1) - cAt(t - 1)) / 2 }; };
}
// a path through places nobody gives a course for, an escort's or a rescuer's: P = [[t, x, z], ...], smooth, her heading the way she moves
function through(P) {
  const n = P.length, V = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)]; return [(b[1] - a[1]) / (b[0] - a[0]), (b[2] - a[2]) / (b[0] - a[0])]; });
  const at = t => { if (t <= P[0][0]) return [P[0][1] + V[0][0] * (t - P[0][0]), P[0][2] + V[0][1] * (t - P[0][0])]; if (t >= P[n - 1][0]) return [P[n - 1][1] + V[n - 1][0] * (t - P[n - 1][0]), P[n - 1][2] + V[n - 1][1] * (t - P[n - 1][0])]; let i = 0; while (t > P[i + 1][0]) i++; const d = P[i + 1][0] - P[i][0], u = (t - P[i][0]) / d, h = [2 * u ** 3 - 3 * u * u + 1, (u ** 3 - 2 * u * u + u) * d, 3 * u * u - 2 * u ** 3, (u ** 3 - u * u) * d]; return [1, 2].map(k => h[0] * P[i][k] + h[1] * V[i][k - 1] + h[2] * P[i + 1][k] + h[3] * V[i + 1][k - 1]); };
  const cAt = t => brg(at(t - .5), at(t + .5)); return t => { const p = at(t); return { x: p[0], z: p[1], h: cAt(t), kn: dist(at(t - .5), at(t + .5)) / KN, turn: ((cAt(t + 1) - cAt(t - 1) + 540) % 360 - 180) / 2 }; };
}
const point = (s, fwd, stbd) => { const u = dir(s.h); return [s.x + u[0] * fwd - u[1] * stbd, s.z + u[1] * fwd + u[0] * stbd]; };

// a torpedo: from a tube to a place on a ship, arriving at the second she was seen to be hit; or a miss on its own course
function torpHit(boat, end, tf, th, ship, fwd, side, half) { const a = boat(tf), S = point(a, end, 0), T = ship(th), H = point(T, fwd, side * half); const d = dist(S, H), c = brg(S, H); return { tf, th, S, c, v: d / (th - tf), end: th, hit: { ship, fwd, side }, H }; }
function torpMiss(boat, end, tf, c, runYd = 4500) { const a = boat(tf), S = point(a, end, 0), v = 46.3 * KN; return { tf, th: null, S, c, v, end: tf + runYd * YD / v }; }
const torpAt = (k, t) => { const d = (Math.min(t, k.end) - k.tf) * k.v, u = dir(k.c); return [k.S[0] + u[0] * d, k.S[1] + u[1] * d]; };

const BOW = 150, STERN = -146;                                                    // the tubes' mouths from amidships, feet
const ACTS = {};                                                                  // each page's positions.js fills this
