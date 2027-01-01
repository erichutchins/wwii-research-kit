// The attack fit, as the engagement page has it (site/engage.js, attackFit), unchanged.
  const YD_KN = 2025.37 / 3600;   // yards a second at one knot
  function attackFit(A) {
    const rec = k => (A.recorded[k] || {}).value, ass = k => (A.assumed[k] || {}).value;
    const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI, n360 = a => ((a % 360) + 360) % 360;
    const course = +rec("course"), vs = +rec("speed_kn") * YD_KN, rate = +ass("swing_rate_dps") || 0;
    const first = rec("swing") === "starboard" ? 1 : -1, side = rec("turn") === "left" ? -1 : 1;
    const vj = +rec("approach_kn") * YD_KN, T = +rec("firing_s"), r0 = +rec("first_shot_yd"), b0 = +rec("first_shot_rel");
    const last = +rec("last_shot_rel"), bombYd = +rec("bomb_yd") || null, dt = 0.05;
    // the ship, tabulated every dt for a given reversal time
    function shipTable(tRev) {
      const tab = [{ x: 0, y: 0, h: course }];
      for (let i = 1; i * dt <= T + 4 + 1e-9; i++) {
        const p = tab[i - 1], u = (i - 1) * dt, h = p.h + (u < tRev ? first : -first) * rate * dt;
        tab.push({ x: p.x + Math.sin(rad(p.h)) * vs * dt, y: p.y + Math.cos(rad(p.h)) * vs * dt, h });
      }
      return t => { const i = Math.max(0, Math.min(tab.length - 1, Math.round(t / dt))); return tab[i]; };
    }
    const start = [Math.sin(rad(course + b0)) * r0, Math.cos(rad(course + b0)) * r0];
    function fly(ship, h0, run, radius, keep = true) {
      const aim = ship(T), turn = deg(vj / radius) * dt * side;
      let p = start.slice(), h = course + h0, t = 0, tTurn = null, tOut = null;
      const path = [{ t, x: p[0], y: p[1], h }];
      const step = () => { p = [p[0] + Math.sin(rad(h)) * vj * dt, p[1] + Math.cos(rad(h)) * vj * dt]; t += dt; if (keep) path.push({ t, x: p[0], y: p[1], h }); };
      while (t < run / vj - 1e-9) step();
      tTurn = t;
      for (let n = 0; n < 2000; n++) {
        const want = deg(Math.atan2(aim.x - p[0], aim.y - p[1])), off = n360((want - h) * side);
        if (off < Math.abs(turn) * 1.01 || off > 350) break;
        h += turn; step();
      }
      tOut = t;
      const d = Math.hypot(aim.x - p[0], aim.y - p[1]);
      h = deg(Math.atan2(aim.x - p[0], aim.y - p[1]));
      while (t < tOut + d / vj - dt / 2) step();
      return { path, tTurn, tOut, tEnd: tOut + d / vj, h0, run, radius };
    }
    const rel = (ship, q) => { const s = ship(q.t), dx = q.x - s.x, dy = q.y - s.y; return { r: Math.hypot(dx, dy), rb: n360(deg(Math.atan2(dx, dy)) - s.h), along: Math.hypot(dx, dy) * Math.cos(Math.atan2(dx, dy) - rad(s.h)) }; };
    function score(ship, f) {
      const q = f.path[Math.max(0, f.path.length - 1 - Math.round(2 / dt))], rbIn = rel(ship, q).rb;
      let aft = null; f.path.forEach(x => { if (x.t > f.tOut) return; const r = rel(ship, x); if (!aft || r.along < aft.along) aft = { ...x, ...r }; });
      const e = ((f.tEnd - T) / 0.5) ** 2 + ((((rbIn - last) % 360) + 540) % 360 - 180) ** 2 / 9 + (bombYd ? ((aft.r - bombYd) / 50) ** 2 : 0)
        + (300 / f.radius) ** 2;   // of the paths that fit, the widest turn: the gentlest bank that meets the record
      return { e, rbIn, aft };
    }
    // for a heading and a run, the radius that makes the flight take the form's time (wider is longer), or null. The
    // ship's swing reverses as the turn begins, at the end of the run
    function timed(h0, run) {
      const ship = shipTable(run / vj);
      let lo = 200, hi = 3000;
      if (fly(ship, h0, run, lo, false).tEnd > T || fly(ship, h0, run, hi, false).tEnd < T) return null;
      for (let n = 0; n < 12; n++) { const m = (lo + hi) / 2; if (fly(ship, h0, run, m, false).tEnd > T) hi = m; else lo = m; }
      return { ship, f: fly(ship, h0, run, (lo + hi) / 2) };
    }
    let best = null;
    const tryOne = (h0, run) => { if (run < 0) return; const c = timed(h0, run); if (!c) return; const s = score(c.ship, c.f); if (!best || s.e < best.s.e) best = { ...c, s }; };
    for (let h0 = 110; h0 <= 210; h0 += 10) for (let run = 0; run <= 1800; run += 150) tryOne(h0, run);
    for (let m = 5, n = 0; n < 5; m /= 2, n++) { const c = best.f; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) tryOne(c.h0 + i * m, c.run + j * m * 15); }
    const ship = best.ship, tRev = best.f.tTurn;
    const f = best.f, path = f.path;
    const plane = t => { const i = Math.max(0, Math.min(path.length - 1, Math.round(t / dt))); return { ...path[i], ...rel(ship, path[i]) }; };
    const g = 9.80665, vms = +rec("approach_kn") * 0.514444, rm = f.radius * 0.9144;
    return { ship, plane, tRev, tTurn: f.tTurn, tOut: f.tOut, tEnd: f.tEnd, tBomb: best.s.aft.t, bomb: { x: best.s.aft.x, y: best.s.aft.y, r: best.s.aft.r, rb: best.s.aft.rb },
             h0: f.h0, run: f.run, radius: f.radius, bank: deg(Math.atan(vms * vms / (g * rm))), rbIn: best.s.rbIn,
             start: { x: start[0], y: start[1] }, headAt: t => n360(ship(t).h) };
  }
