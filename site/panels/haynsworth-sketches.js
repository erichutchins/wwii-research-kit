// USS Haynsworth (DD-700), 6 April 1945: the sketches beside each of the day's decisions (decisions.js draws the cards
// from records/engagements/haynsworth-1945-04-06/decisions.yml; these are keyed by each decision's id). Each is a pair:
// what the records say happened, and what the bulletins advised, with a caption; schematic, not to scale except where
// a scale is drawn. Silhouettes are silhouettes.js's (SHIPS, AIRCRAFT): the SUMNER class profile (ONI 222-US) and its
// main deck from the class's general plan, the Judy (CINCPAC-CINCPOA Bulletin 105-45) and the Corsair (FM 30-30).
window.DecisionSketches = window.DecisionSketches || {};
window.DecisionSketches["haynsworth-1945-04-06"] = (() => {
  const SK = {
    W: 300, H: 180,
    hull: "M-10,0L-7,-3L8,-3L12,0L8,3L-7,3Z",
    plane: "M0,-7L1.2,-1.5L8,0L8,1.5L1.2,1L0.8,5L3,6.5L-3,6.5L-0.8,5L-1.2,1L-8,1.5L-8,0L-1.2,-1.5Z",
    dd(g, x, y, hdg, c, label, o = {}) { const k = g.append("g").attr("transform", `translate(${x},${y})`);
      k.append("path").attr("d", SK.hull).attr("transform", `rotate(${hdg - 90})`).attr("fill", o.hollow ? "var(--surface)" : c).attr("stroke", c).attr("stroke-width", 1.2);
      if (label) g.append("text").attr("x", x + (o.dx ?? 0)).attr("y", y + (o.dy ?? 16)).attr("text-anchor", o.anchor || "middle").style("fill", c).style("font-weight", c === "var(--c1)" ? 600 : 400).text(label); },
    pl(g, x, y, rot, c, sc = 1) { g.append("path").attr("d", SK.plane).attr("transform", `translate(${x},${y}) rotate(${rot}) scale(${sc})`).attr("fill", c); },
    flight(g, x, y, n, c, per = 4) { for (let i = 0; i < n; i++) SK.pl(g, x + (i % per - (Math.min(n, per) - 1) / 2) * 11, y + Math.floor(i / per) * 11, 0, c, .7); },
    group(g, x, y, r = 13) { g.append("circle").attr("cx", x).attr("cy", y).attr("r", r).attr("fill", "var(--wash)").attr("stroke", "var(--ink-3)").attr("stroke-dasharray", "2 3");
      g.append("path").attr("d", d3.symbol(d3.symbolCross, 30)()).attr("transform", `translate(${x},${y})`).attr("fill", "var(--ink)"); },
    // an aircraft's traced plan view, nose up before rotating, `ft` px per foot
    planView(g, v, spanFt, x, y, hdg, ft, c) { const sc = spanFt * ft / 100; g.append("path").attr("d", v.d).attr("transform", `translate(${x},${y}) rotate(${hdg}) scale(${sc}) translate(-50,${-v.h / 2})`).attr("fill", c); },
    // her hull from above, the class's main deck traced from its general plan (silhouettes.yml, sumner `plan`)
    hullPlan(g, x, y, hdg, ft, c) { const p = SHIPS.sumner.plan; g.append("path").attr("d", p.d).attr("transform", `translate(${x},${y}) rotate(${hdg - 90}) scale(${ft}) translate(${-p.length / 2},0)`).attr("fill", c); },
    t(g, x, y, s, o = {}) { return g.append("text").attr("x", x).attr("y", y).attr("text-anchor", o.a || "middle").style("fill", o.c || "var(--ink-2)").style("font-style", o.i ? "italic" : null).style("font-weight", o.b ? 600 : null).text(s); },
    arrow(g, pts, c, o = {}) { const id = "ah" + Math.random().toString(36).slice(2, 8);
      g.append("defs").append("marker").attr("id", id).attr("viewBox", "0 0 10 10").attr("refX", 8).attr("refY", 5).attr("markerWidth", 6).attr("markerHeight", 6).attr("orient", "auto-start-reverse").append("path").attr("d", "M0,0L10,5L0,10z").attr("fill", c);
      g.append("path").attr("d", (o.curve ? d3.line().curve(d3.curveBasis) : d3.line())(pts)).attr("fill", "none").attr("stroke", c).attr("stroke-width", o.w || 1.4).attr("stroke-dasharray", o.dash || null).attr("marker-end", `url(#${id})`); },
    // the three pickets round the group, 12 miles = 62 px
    stations(g, f) { const cx = 150, cy = 112, R = 62; SK.group(g, cx, cy);
      g.append("circle").attr("cx", cx).attr("cy", cy).attr("r", R).attr("fill", "none").attr("stroke", "var(--ink-3)").attr("stroke-opacity", .5);
      SK.t(g, cx + 4, cy + R + 13, "12 miles", { a: "start", c: "var(--ink-3)" });
      [[300, "Walker", "var(--ink-2)"], [0, "Weeks", "var(--ink-2)"], [60, "Haynsworth", "var(--c1)"]].forEach(([b, n, c]) => { const a = b * Math.PI / 180; f(cx + Math.sin(a) * R, cy - Math.cos(a) * R, n, c, b); }); },
    // a range line from a ship or the group, in miles, 0 at the left
    rangeLine(g, max, label, zones) { const x = d3.scaleLinear([0, max], [24, 286]), y = 120;
      if (zones) { g.append("rect").attr("x", x(50)).attr("width", x(max) - x(50)).attr("y", y - 40).attr("height", 40).attr("fill", "var(--wash)");
        SK.t(g, (x(50) + x(max)) / 2, y - 62, "met out here,", { c: "var(--ink-3)", i: true }); SK.t(g, (x(50) + x(max)) / 2, y - 49, "few get through", { c: "var(--ink-3)", i: true });
        SK.t(g, (x(0) + x(50)) / 2, y - 62, "met in here,", { c: "var(--ink-3)", i: true }); SK.t(g, (x(0) + x(50)) / 2, y - 49, "more get through", { c: "var(--ink-3)", i: true }); }
      g.append("line").attr("x1", x(0)).attr("x2", x(max)).attr("y1", y).attr("y2", y).attr("stroke", "var(--ink-3)");
      x.ticks(5).forEach(v => { g.append("line").attr("x1", x(v)).attr("x2", x(v)).attr("y1", y).attr("y2", y + 4).attr("stroke", "var(--ink-3)"); SK.t(g, x(v), y + 16, v); });
      SK.t(g, 286, y + 54, label, { a: "end", c: "var(--ink-3)" }); return { x, y }; },
    profile(g, mark) { // the SUMNER class profile traced from ONI 222-US p. 83, to scale: 376 ft over 276 px
      const k = 276 / 376, x0 = 12, y0 = 132, F = (ft, h) => [x0 + ft * k, y0 - h * k];
      g.append("path").attr("d", SHIPS.sumner.d).attr("transform", `translate(${x0},${y0}) scale(${k})`).attr("fill", "var(--ink-3)").attr("fill-opacity", .75);
      g.append("line").attr("x1", x0 - 4).attr("x2", x0 + 280).attr("y1", y0).attr("y2", y0).attr("stroke", "var(--ink-3)").attr("stroke-opacity", .6);
      SK.t(g, F(250, 0)[0], y0 + 16, "bridge", { c: "var(--ink-3)" }); SK.t(g, F(165, 0)[0], y0 + 16, "after stack", { c: "var(--ink-3)" }); SK.t(g, 288, y0 + 16, "bow", { a: "end", c: "var(--ink-3)" });
      g.append("path").attr("d", `M${x0},${y0 + 26}h${50 * k}M${x0},${y0 + 23}v6M${x0 + 50 * k},${y0 + 23}v6`).attr("stroke", "var(--ink-3)"); SK.t(g, x0 + 50 * k + 4, y0 + 30, "50 ft", { a: "start", c: "var(--ink-3)" });
      mark(F, k); }
  };
  const SKETCH = [
    { verdict: ["differed", "Each station had one destroyer. The bulletins wanted two or more."],
      a: [g => SK.stations(g, (x, y, n, c) => SK.dd(g, x, y, 90, c, n)), "One destroyer on each station, 12 miles out (COMDESRON 62)."],
      b: [g => SK.stations(g, (x, y, n, c) => { SK.dd(g, x - 9, y, 90, c); SK.dd(g, x + 9, y + 2, 90, c, n); }), "Two to a station at least (April); two or more where attacks were heaviest (August)."] },
    { verdict: ["differed", "Sixteen fighters guarded the group. None are recorded over the pickets."],
      a: [g => { SK.stations(g, (x, y, n, c) => { SK.dd(g, x, y, 90, c, n); SK.t(g, x, y - 9, "none recorded", { c: "var(--ink-3)", i: true }); }); SK.flight(g, 150, 138, 16, "var(--ink)"); SK.t(g, 206, 150, "16 fighters", { a: "start", b: true }); }, "Sixteen fighters over the group itself, 0900 to 1325 (Essex). The records read so far give the pickets none."],
      b: [g => SK.stations(g, (x, y, n, c) => { SK.dd(g, x, y, 90, c, n); SK.flight(g, x, y - 24, n === "Haynsworth" ? 8 : 4, c); }), "At least one division of four over every picket, two by the time an attack develops (August, p. 21)."] },
    { verdict: ["matched", "Seen at 80 miles, met at 42 to 45: close to the 50-mile mark doctrine aimed for."],
      a: [g => { const { x, y } = SK.rangeLine(g, 100, "miles from the group", true); SK.group(g, x(0), y, 8);
        g.append("rect").attr("x", x(80) - 4).attr("y", y - 4).attr("width", 8).attr("height", 8).attr("fill", "var(--surface)").attr("stroke", "var(--ink)"); SK.t(g, x(80), y - 22, "seen, 1145");
        SK.arrow(g, [[x(78), y - 12], [x(47), y - 12]], "var(--ink)"); [42, 45].forEach(v => g.append("path").attr("d", d3.symbol(d3.symbolCross, 50)()).attr("transform", `translate(${x(v)},${y}) rotate(45)`).attr("fill", "var(--ink)"));
        SK.t(g, x(43.5), y + 30, "met at 42-45", { b: true }); }, "Both raids plotted at 80 miles and met by the fighters 42 to 45 miles out (Bunker Hill)."],
      b: [g => { const { x, y } = SK.rangeLine(g, 100, "miles from the group", true); SK.group(g, x(0), y, 8);
        g.append("line").attr("x1", x(100)).attr("x2", x(100)).attr("y1", y - 40).attr("y2", y + 22).attr("stroke", "var(--ink)"); SK.t(g, x(100) - 4, y + 32, "fighters sent at 100", { a: "end", b: true }); }, "Send the nearest fighter division once a bogey is inside 100 miles; met 50 miles out, only a few raiders get through (August, p. 17)."] },
    { verdict: ["differed", "This raid was not met far out. The fighters only reached it inside 22 miles of her."],
      a: [g => { const { x, y } = SK.rangeLine(g, 100, "miles from Haynsworth", true); SK.dd(g, x(0), y, 20, "var(--c1)");
        g.append("rect").attr("x", x(22) - 4).attr("y", y - 4).attr("width", 8).attr("height", 8).attr("fill", "var(--surface)").attr("stroke", "var(--ink)"); SK.t(g, x(22) + 8, y + 4, "bogey at 22", { a: "start" });
        SK.arrow(g, [[x(21), y - 12], [x(1), y - 12]], "var(--ink)"); g.append("line").attr("x1", x(3)).attr("x2", x(19)).attr("y1", y - 19).attr("y2", y - 19).attr("stroke", "var(--ink-3)").attr("stroke-dasharray", "2 2");
        SK.t(g, x(1), y - 25, "fighters merge, range not given", { a: "start", c: "var(--ink-3)", i: true }); SK.t(g, x(0) - 6, y + 32, "passed close aboard", { a: "start", b: true }); }, "1232: bogey at 22 miles; fighters merged with it on the scope until it passed close aboard (war diary)."],
      b: [g => { const { x, y } = SK.rangeLine(g, 100, "miles from the ship", true); SK.dd(g, x(0), y, 90, "var(--ink-2)");
        SK.arrow(g, [[x(96), y - 14], [x(54), y - 14]], "var(--ink)"); SK.t(g, x(75), y - 20, "meet it here"); }, "A raider broken away close in is the one that gets through; more than half never saw a fighter at all (August, p. 17)."] },
    { verdict: ["matched", "The bulletin's warning came true: a plane chased by fighters picked the nearest ship."], h: 250,
      a: [g => { const cx = 150, cy = 135, k = 85 / 1500, P = (rb, r) => [cx + Math.sin(rb * Math.PI / 180) * r, cy - Math.cos(rb * Math.PI / 180) * r];
        [1000, 1500].forEach(y => { g.append("circle").attr("cx", cx).attr("cy", cy).attr("r", y * k).attr("fill", "none").attr("stroke", "var(--ink-3)").attr("stroke-opacity", .45).attr("stroke-dasharray", "2 3"); SK.t(g, cx + 4, cy + y * k + 12, y.toLocaleString("en") + " yd", { a: "start", c: "var(--ink-3)" }); });
        const FT = 80 / 376; SK.hullPlan(g, cx, cy, 0, FT, "var(--c1)");
        // 1245: the dogfight heard to port, range not given (the war diary's port bow to beam)
        SK.arrow(g, d3.range(315, 269, -5).map(b => P(b, 105)), "var(--ink-3)", { dash: "3 3" }); SK.t(g, 8, 50, "1245 dogfight heard,", { a: "start", c: "var(--ink-3)" }); SK.t(g, 8, 62, "port bow to beam", { a: "start", c: "var(--ink-3)" });
        { const [x, y] = P(225, 1500 * k); g.append("path").attr("d", d3.symbol(d3.symbolCross, 50)()).attr("transform", `translate(${x},${y}) rotate(45)`).attr("fill", "var(--ink)"); SK.t(g, x - 6, y - 16, "splash, 1,500 yd,", { a: "end" }); SK.t(g, x - 6, y - 4, "port quarter", { a: "end" }); }
        g.append("ellipse").attr("cx", 210).attr("cy", 30).attr("rx", 48).attr("ry", 10).attr("fill", "var(--wash)").attr("stroke", "var(--ink-3)").attr("stroke-dasharray", "2 3"); SK.t(g, 210, 34, "cloud, ~1,500 ft", { c: "var(--ink-3)", i: true });
        const dive = P(35, 40), out = P(62, 112), back = P(100, 98);
        SK.arrow(g, [[196, 42], [dive[0] + 4, dive[1] - 14]], "var(--ink)"); SK.planView(g, AIRCRAFT.judy.plan, 37.8, dive[0] + 6, dive[1] - 24, 205, FT, "var(--ink)"); SK.planView(g, AIRCRAFT.corsair.plan, 41, dive[0] - 7, dive[1] - 28, 205, FT, "var(--ink-3)"); SK.planView(g, AIRCRAFT.corsair.plan, 41, dive[0] + 19, dive[1] - 22, 205, FT, "var(--ink-3)");
        SK.t(g, 296, 12, "1 dives on her stbd bow, a Corsair each side", { a: "end" });
        SK.arrow(g, [dive, [dive[0] + 30, dive[1] - 20], out], "var(--ink)", { curve: 1, dash: "4 3" }); SK.t(g, 296, out[1] - 10, "2 heads away", { a: "end" });
        SK.arrow(g, [out, [out[0] + 28, out[1] + 30], back, [cx + 24, cy], [cx + 6, cy - 8]], "var(--ink)", { curve: 1, w: 2 }); SK.t(g, 296, back[1] + 26, "4 turns right, wings over, in", { a: "end" });
        { const [x, y] = P(90, 1000 * k); g.append("circle").attr("cx", x).attr("cy", y).attr("r", 3).attr("fill", "var(--ink-3)"); SK.t(g, x + 6, y - 14, "bomb,", { a: "start", c: "var(--ink-3)" }); SK.t(g, x + 6, y - 2, "~1,000 yd abeam", { a: "start", c: "var(--ink-3)" }); }
        SK.arrow(g, [[cx - 2, cy - 42], [cx - 12, cy - 50], [cx - 22, cy - 50]], "var(--c1)", { curve: 1 }); SK.t(g, cx - 24, cy - 58, "3 25 kn, swings left", { a: "end", c: "var(--c1)" }); SK.t(g, cx - 24, cy - 46, "then right", { a: "end", c: "var(--c1)" });
        g.append("path").attr("d", d3.symbol(d3.symbolCross, 70)()).attr("transform", `translate(${cx + 4},${cy - 8}) rotate(45)`).attr("fill", "var(--hit)"); SK.t(g, cx - 10, cy + 22, "5 1250 hit", { a: "end", c: "var(--hit)", b: true });
        SK.t(g, 150, 244, "bow up (course 020°); ship and planes to one scale, 11× the rings'", { c: "var(--ink-3)", i: true }); },
        "Drawn at the bearings the war diary and action report give: the dogfight to port at 1245, a splash 1,500 yards on the port quarter, then fire “on to starboard bow, almost overhead” and the dive. Ranges here are the splash's and the bomb's; the turn-away and the return are schematic, and the path fitted to her AA action form (first shot 1,500 yards, 040° relative) is the attack figure's, above. Her hull is drawn to her printed length and beam, the Judy and Corsairs from their traced plates, all at one scale, about 11 times that of the range rings so they can be seen. The two reports differ on the dogfight's track (port bow to beam, or beam forward across the bow)."],
      b: [g => { SK.group(g, 230, 140, 16); SK.t(g, 230, 170, "the group");
        SK.dd(g, 110, 120, 90, "var(--ink-2)", "nearest ship"); SK.pl(g, 70, 40, 140, "var(--ink)"); SK.pl(g, 52, 30, 140, "var(--ink-3)", .8);
        SK.arrow(g, [[76, 48], [104, 108]], "var(--ink)", { w: 2 }); SK.arrow(g, [[80, 44], [212, 128]], "var(--ink-3)", { dash: "3 3" }); SK.t(g, 160, 70, "not the carriers", { c: "var(--ink-3)", i: true }); }, "Under attack by fighters, the enemy “selects targets of opportunity, attacking the nearest surface ship” (April, p. 3-4)."] },
    { verdict: ["unclear", "She turned to keep every gun bearing, as both bulletins urged. Whether her beam faced the plane's run isn't recorded."],
      a: [g => { const cx = 130, cy = 96; g.append("path").attr("d", "M-3,-14L0,-20L3,-14L3,14L-3,14Z").attr("transform", `translate(${cx},${cy})`).attr("fill", "var(--c1)");
        SK.t(g, cx, cy + 34, "25 knots", { b: true, c: "var(--c1)" });
        SK.arrow(g, [[cx - 2, cy - 24], [cx - 16, cy - 36], [cx - 34, cy - 36]], "var(--c1)", { curve: 1, w: 1.8 }); SK.t(g, cx - 36, cy - 44, "1 swung left", { a: "end", c: "var(--c1)" }); SK.t(g, cx - 36, cy - 32, "to bring guns", { a: "end", c: "var(--c1)" });
        SK.arrow(g, [[cx + 2, cy - 24], [cx + 16, cy - 36], [cx + 34, cy - 36]], "var(--c1)", { curve: 1, w: 1.8 }); SK.t(g, cx + 36, cy - 44, "3 then right", { a: "start", c: "var(--c1)" }); SK.t(g, cx + 36, cy - 32, "all guns bearing", { a: "start", c: "var(--c1)" });
        SK.pl(g, 262, 120, 270, "var(--ink)"); SK.arrow(g, [[250, 120], [cx + 8, cy + 4]], "var(--ink)", { dash: "4 3" }); SK.t(g, 290, 142, "2 the Judy turns right, back in", { a: "end" });
        SK.t(g, 150, 170, "fire: main battery, stbd 20 mm and 40 mm", { c: "var(--ink-2)" }); },
        "From the war diary: 25 knots, swung left to bring the guns to bear; the main battery and starboard 20 mm and 40 mm opened; as the Judy turned right, the left swing was checked and she swung right to keep all guns bearing. Her heading at each moment isn't given."],
      b: [g => { SK.dd(g, 80, 110, 0, "var(--ink-2)"); SK.pl(g, 80, 40, 180, "var(--ink)"); SK.arrow(g, [[80, 50], [80, 92]], "var(--ink)", { dash: "4 3" }); SK.t(g, 80, 30, "a dive:"); SK.t(g, 80, 140, "beam to it");
        SK.dd(g, 220, 110, 90, "var(--ink-2)"); SK.pl(g, 160, 110, 90, "var(--ink)"); SK.arrow(g, [[172, 110], [204, 110]], "var(--ink)", { dash: "4 3" }); SK.t(g, 220, 30, "a low run:"); SK.t(g, 220, 140, "beam away"); SK.t(g, 220, 156, "beam runs hit 57%", { c: "var(--ink-3)", i: true }); }, "Turn at high speed: beam to a diving plane, beam away from a low one, without spoiling the guns' aim (August, p. 16)."] },
    { verdict: ["matched", "She was hit where the bulletin said destroyers usually were: just abaft the bridge."],
      a: [g => SK.profile(g, (F, k) => { const [hx, hy] = F(226, 24);
        const jv = AIRCRAFT.judy.profile, jl = 33.6 * k, js = jl / 100; g.append("path").attr("d", jv.d).attr("transform", `translate(${hx - 4},${hy - 12}) rotate(-135) scale(${js}) translate(0,${-jv.h / 2})`).attr("fill", "var(--ink)");
        g.append("line").attr("x1", hx - 34).attr("y1", hy - 42).attr("x2", hx - 8).attr("y2", hy - 16).attr("stroke", "var(--ink)").attr("stroke-dasharray", "3 2");
        g.append("path").attr("d", d3.symbol(d3.symbolCross, 110)()).attr("transform", `translate(${hx},${hy}) rotate(45)`).attr("fill", "var(--hit)");
        SK.t(g, hx - 40, hy - 48, "Judy, same scale", { a: "end" }); SK.t(g, hx + 10, hy - 30, "1250, main radio", { a: "start", c: "var(--hit)", b: true }); SK.t(g, hx + 10, hy - 18, "(place approximate)", { a: "start", c: "var(--ink-3)", i: true }); }),
        "Her class's outline traced from the ONI 222-US plate, with the Judy to the same scale. The hit: the main radio transmitter room, abaft the bridge, at the 40 mm mount 41 (action report); the reports give no frame for the impact, so its place is approximate."],
      b: [g => SK.profile(g, (F, k) => { const box = (a, b, h, l) => { const [x1, y1] = F(a, h), [x2] = F(b, 0); g.append("rect").attr("x", x1).attr("y", y1).attr("width", x2 - x1).attr("height", F(0, 10)[1] - y1).attr("fill", "none").attr("stroke", "var(--ink)").attr("stroke-dasharray", "4 3"); return [x1, x2, y1]; };
        const [, bx2, by] = box(200, 275, 62); SK.t(g, bx2 + 5, by + 12, "the bridge", { a: "start" });
        const [ax1, ax2, ay] = box(115, 185, 44); SK.t(g, (ax1 + ax2) / 2, ay - 20, "superstructure"); SK.t(g, (ax1 + ax2) / 2, ay - 7, "aft"); }),
        "“The bridge, and superstructure aft, are favorite points of aim” on destroyers (April, p. 3-5). The boxes mark those parts on her class's traced outline."] },
    { verdict: ["differed", "One destroyer replaced one destroyer. The August summary describes a whole division."],
      a: [g => { SK.group(g, 60, 130, 16); SK.t(g, 60, 162, "the group"); SK.t(g, 230, 40, "station #1", { c: "var(--ink-3)" });
        g.append("circle").attr("cx", 230).attr("cy", 70).attr("r", 18).attr("fill", "none").attr("stroke", "var(--ink-3)").attr("stroke-dasharray", "2 3");
        SK.arrow(g, [[214, 82], [82, 124]], "var(--c1)", { w: 2 }); SK.dd(g, 150, 102, 250, "var(--c1)", "Haynsworth, blind", { dy: 22 });
        SK.arrow(g, [[80, 116], [210, 66]], "var(--ink-2)", { dash: "4 3" }); SK.dd(g, 230, 70, 60, "var(--ink-2)", "Waldron, alone", { dy: 34 }); }, "Radar and radio out, she comes in to the group; Waldron is sent out to take station #1 alone (Waldron war diary)."],
      b: [g => { SK.group(g, 60, 130, 16); SK.t(g, 60, 162, "the group"); SK.t(g, 230, 30, "station #1", { c: "var(--ink-3)" });
        [[-12, -10], [12, -10], [-12, 10], [12, 10]].forEach(([dx, dy]) => SK.dd(g, 230 + dx, 70 + dy, 60, "var(--ink-2)")); SK.t(g, 230, 104, "a division of four,"); SK.t(g, 230, 118, "under its own commander");
        SK.arrow(g, [[80, 116], [204, 76]], "var(--ink-2)", { dash: "4 3" }); }, "A knocked-out fast-carrier picket station got “not less than a division” (August, p. 21). The summary doesn't say from when."] }
  ];

  const IDS = ["pickets", "cap", "raids", "bogey", "judy", "guns", "hit", "relief"];
  return Object.fromEntries(SKETCH.map((s, i) => [IDS[i], s]));
})();
