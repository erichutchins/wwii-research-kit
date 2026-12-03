// One air attack on a ship, second by second (the build's `attack`, from an engagement's attack.yml): the ship's own
// antiaircraft action form gives the first shot's bearing, range and height, the last shot's bearing, the seconds
// between them, the plane's speed and its turn, and which way she swung; Engage.attackFit fits a path through them.
// Seen from above, north up, to one scale: the ship's hull traced from her class's general plan (silhouettes.yml, the
// class's `plan`), the plane's plan view from its recognition plate, enlarged so it can be seen; rings at 500 and 1,000
// yards round her. What the form gives is drawn solid and listed with its page; the path between is ours, drawn
// dashed ahead of the plane, and every assumption is listed with its reason under the figure.
window.AttackPanel = (() => {
  const E = Engage, esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ENL = 6;   // the plane drawn six times its size
  const three = v => String(Math.round(((v % 360) + 360) % 360)).padStart(3, "0");
  const LABEL = { course: "Her course", speed_kn: "Her speed, knots", first_shot_rel: "First shot, relative bearing", first_shot_yd: "First shot, range (yards)",
    first_shot_ft: "First shot, the plane's height (ft)", last_shot_rel: "Last shot, relative bearing", firing_s: "First shot to last (s)",
    tracking_s: "Tracking to first shot (s)", first_hits_s: "First hits (s)", approach_kn: "Approach speed, knots", approach_ft: "Approach height (ft)",
    turn: "The plane's turn", swing: "Her first swing", bomb_yd: "The bomb, yards off", cloud_ft: "Cloud base (ft)",
    swing_rate_dps: "Her rate of turn, degrees a second", reverse_at: "When her swing reversed", path: "The plane's path", bomb_at: "Where the bomb fell" };
  function mount(host, D) {
    const A = D.attack, F = E.attackFit(A), rec = k => (A.recorded[k] || {}).value;
    const part = (D.participants || []).find(p => p.id === A.ship) || {}, hull = (SHIPS[part.sil] || {}).plan, plane = (AIRCRAFT[A.plane] || {}).plan;
    const pspan = (AIRCRAFT[A.plane] || {}).span || 40;
    const T1 = F.tEnd + 2, dt = 0.25, S = u => F.ship(Math.min(u, F.tEnd)), P = u => F.plane(Math.min(u, F.tEnd));
    // the frame: the whole flight and the ship's track, padded
    // (the plane's path with a margin, and the 1,000-yard ring round her at every moment)
    const pts = d3.range(0, F.tEnd + dt, dt).flatMap(u => [[P(u).x - 150, P(u).y - 150], [P(u).x + 150, P(u).y + 150],
      [S(u).x - 1040, S(u).y - 1040], [S(u).x + 1040, S(u).y + 1040]]);
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), pad = 0;
    const x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad;
    const W = Math.max(320, Math.min(600, host.clientWidth || 600)), k = W / (x1 - x0), H = Math.round((y1 - y0) * k), X = x => (x - x0) * k, Y = y => (y1 - y) * k, FT = k / 3;
    const root = d3.select(host).append("figure").attr("class", "at");
    const ctl = root.append("div").attr("class", "at-ctl");
    const out = ctl.append("output").attr("class", "at-clock typed");
    const play = ctl.append("button").attr("type", "button").text("Play");
    const slowL = ctl.append("label"), slow = slowL.append("input").attr("type", "checkbox"); slowL.append("span").text(" half speed");
    const rng = ctl.append("input").attr("type", "range").attr("min", 0).attr("max", T1).attr("step", 0.05).attr("value", 0).attr("aria-label", "Seconds from the first shot");
    const svg = root.append("svg").attr("viewBox", `0 0 ${W} ${H}`).attr("width", "100%").attr("role", "img")
      .attr("aria-label", `The attack from above, north up: ${part.name || "the ship"} and the plane, from the first shot to the hit, fitted to her action form`);
    const ahead = svg.append("path").attr("class", "at-ahead"), flown = svg.append("path").attr("class", "at-flown");
    const wake = svg.append("path").attr("class", "at-wake");
    const rings = svg.append("g").attr("class", "at-rings");
    [500, 1000].forEach(r => { rings.append("circle").attr("r", r * k); rings.append("text").attr("x", 3).attr("y", r * k - 3).text(r === 1000 ? "1,000 yd" : "500"); });
    const fire = svg.append("line").attr("class", "at-fire");
    const shipG = svg.append("g");
    if (hull) shipG.append("path").attr("class", "fill-us").attr("d", hull.d).attr("transform", `rotate(-90) translate(${-hull.length / 2},0)`);
    const bomb = svg.append("g").attr("class", "at-bomb").attr("opacity", 0);
    bomb.append("circle").attr("cx", X(F.bomb.x)).attr("cy", Y(F.bomb.y)).attr("r", 5);
    bomb.append("text").attr("x", X(F.bomb.x) + 9).attr("y", Y(F.bomb.y) + 4).text("bomb");
    const pl = svg.append("path").attr("class", "fill-jp").attr("d", plane ? plane.d : "M0,-6L5,6L-5,6Z");
    const lab = svg.append("text").attr("class", "at-lbl");
    const hit = svg.append("path").attr("class", "fill-hit").attr("d", d3.symbol(d3.symbolCross, 170)()).attr("opacity", 0);
    // north and scale: a flat frame round her position at the first shot (the station's), yards to degrees
    const st = (D.positions || []).find(p => p.id === "hit") || (D.positions || []).find(p => p.lat != null) || { lat: 0, lon: 0 };
    const yd = 0.9144 / 111320, inv = ([px, py]) => [st.lon + (px / k + x0) * yd / Math.cos(st.lat * Math.PI / 180), st.lat + (y1 - py / k) * yd];
    mapMarks(svg, inv, W, H, { units: ["nm"], at: "top-left", max: Math.min(110, W * 0.2) });
    const place = (el, v, spanFt, x, y, h) => el.attr("transform", `translate(${x},${y}) rotate(${h}) scale(${spanFt * FT * ENL / v.w}) translate(${-v.w / 2},${-v.h / 2})`);
    const phase = root.append("p").attr("class", "at-phase"), read = root.append("p").attr("class", "at-read typed");
    const side = rec("swing") === "starboard" ? "starboard" : "port", other = side === "port" ? "starboard" : "port";
    const PH = [[0, `First shot: ${rec("first_shot_yd").toLocaleString("en")} yards out, ${three(rec("first_shot_rel"))}° relative${rec("first_shot_ft") ? `, the plane ${rec("first_shot_ft")} ft up` : ""}${rec("tracking_s") ? `, ${rec("tracking_s")} seconds after the director began tracking` : ""}. She swings to ${side} at ${rec("speed_kn")} knots to bring her guns to bear.`],
      ...(rec("first_hits_s") ? [[+rec("first_hits_s"), `First hits, ${rec("first_hits_s")} seconds after the first shot.`]] : []),
      [F.tTurn, `The plane turns ${rec("turn")}, in toward her. Her swing to ${side} is checked; she swings to ${other} to keep her guns on it.`],
      [F.tBomb, `Its farthest point aft, about ${Math.round(F.bomb.r / 50) * 50} yards off: where the form's sketch drops the bomb.`],
      [F.tEnd - 3, `The run in, from ${three(rec("last_shot_rel"))}° relative at ${rec("approach_kn")} knots${rec("approach_ft") ? ` and ${rec("approach_ft")} ft` : ""}.`],
      [F.tEnd, `The hit, ${rec("firing_s")} seconds after the first shot.`]].sort((a, b) => a[0] - b[0]);
    function draw(t) {
      t = Math.max(0, Math.min(T1, t)); rng.property("value", t); out.text(`t+${t.toFixed(0).padStart(2, "0")} s`);
      const s = S(t), q = P(t), done = t >= F.tEnd;
      shipG.attr("transform", `translate(${X(s.x)},${Y(s.y)}) rotate(${s.h}) scale(${FT})`);
      rings.attr("transform", `translate(${X(s.x)},${Y(s.y)})`);
      wake.attr("d", d3.line()(d3.range(0, Math.min(t, F.tEnd) + 1e-6, 0.5).map(u => [X(S(u).x), Y(S(u).y)])));
      flown.attr("d", d3.line()(d3.range(0, Math.min(t, F.tEnd) + 1e-6, dt).map(u => [X(P(u).x), Y(P(u).y)])));
      ahead.attr("d", done ? null : d3.line()(d3.range(Math.min(t, F.tEnd), F.tEnd + 1e-6, dt).map(u => [X(P(u).x), Y(P(u).y)])));
      pl.attr("opacity", done ? 0 : 1); if (plane) place(pl, plane, pspan, X(q.x), Y(q.y), q.h);
      const edge = X(q.x) > W - 60;   // near the right edge the name goes left of the plane
      lab.attr("opacity", done ? 0 : 1).attr("text-anchor", edge ? "end" : null).attr("x", X(q.x) + (edge ? -12 : 12)).attr("y", Y(q.y) - 9).text(AIRCRAFT[A.plane] ? AIRCRAFT[A.plane].name.split(" ")[0] : "the plane");
      fire.attr("opacity", done ? 0 : 1).attr("x1", X(s.x)).attr("y1", Y(s.y)).attr("x2", X(q.x)).attr("y2", Y(q.y));
      bomb.attr("opacity", t >= F.tBomb ? 1 : 0);
      hit.attr("opacity", done ? 1 : 0).attr("transform", `translate(${X(s.x)},${Y(s.y)}) rotate(45)`);
      phase.text(PH.filter(p => p[0] <= t + 1e-6).pop()[1]);
      read.text(done ? `hit at t+${F.tEnd.toFixed(0)} s · her head ${three(s.h)}°`
        : `${Math.round(q.r).toLocaleString("en")} yd · ${q.rb < 180 ? "starboard" : "port"} side, ${three(q.rb)}° relative · her head ${three(s.h)}°`);
    }
    // the clock is held here, not read back from the slider, which rounds to its step
    let timer = null, last = 0, now_s = 0;
    const show = t => { now_s = Math.max(0, Math.min(T1, t)); draw(now_s); };
    const stop = () => { if (timer) cancelAnimationFrame(timer); timer = null; play.text("Play"); };
    const tick = now => { show(now_s + (now - last) / 1000 * (slow.property("checked") ? 0.5 : 1)); last = now; if (now_s >= T1) return stop(); timer = requestAnimationFrame(tick); };
    play.on("click", () => { if (timer) return stop(); if (now_s >= T1) show(0); play.text("Pause"); last = performance.now(); timer = requestAnimationFrame(tick); });
    rng.on("input", ev => { stop(); show(+ev.target.value); });
    show(0);
    // what is the record's and what is ours, each with its page or its reason
    const link = c => c && c.href ? ` <a href="${esc(c.href)}" target="_blank" rel="noopener">source</a>` : "";
    const det = root.append("details").attr("class", "at-det");
    det.append("summary").text("What the record gives and what is assumed");
    det.append("p").html(`<b>From the record.</b> ${Object.entries(A.recorded).map(([key, v]) => `${esc(LABEL[key] || key)}: <span class="typed">${esc(v.value)}</span> (${esc(v.source)}${link(v.cite)})`).join("; ")}.`);
    det.append("p").html(`<b>Assumed.</b> ${Object.entries(A.assumed).map(([key, v]) => `${esc(LABEL[key] || key)}: ${esc(v.value)}. ${esc(v.basis)}`).join(" ")}`);
    det.append("p").html(`<b>The fit.</b> ${esc(A.note)} Here: a run of ${Math.round(F.run).toLocaleString("en")} yards from the first shot, then a turn of ${Math.round(F.radius).toLocaleString("en")} yards' radius, a bank of about ${Math.round(F.bank)}° at ${rec("approach_kn")} knots; the run ends ${three(F.rbIn)}° relative, and her head goes from ${three(rec("course"))}° to ${three(F.headAt(F.tRev))}° and back to ${three(F.headAt(F.tEnd))}°. Her hull is drawn to scale; the plane ${ENL} times its size.`);
  }
  return { applies: D => !!D.attack && !!D.attack.recorded, panel: { id: "attack", heading: "The attack, second by second",
    intro: "From the first shot to the hit, seen from above and drawn to one scale, fitted to her own antiaircraft action form: where the plane was when she opened fire, where it was at the last shot, how long between, how fast it came and which way it turned. The path between those is worked out, and said so below.", mount } };
})();
