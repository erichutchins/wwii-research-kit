// The formation, from its centre: a figure for every engagement whose front matter has a `formation` (the build checks
// it; Engage.frame computes it). Many ships moving together are drawn as the fighter director drew them, by bearing and
// range from the group's centre, so the group's own drift across the sea drops out and what is left is the picture the
// records give: the pickets on their stations, the raids closing, each splash and contact where it was reported.
//   - the plot: north up, range on a square-root scale (so a picket at 12 miles and a raid at 80 both fit); the heavy
//     ships' circle (its size assumed), the stations (ordered, not recorded: dashed), the routes through the frame, and
//     the marks of the last twenty minutes, fading;
//   - the strip under it: range from the centre against time over the figure's span, the same marks and lines, with the
//     clock (a slider, or the pointer on the strip);
//   - beside them, where each ship's own record put her at the moment most of them wrote a fix, round the centre's own
//     position: the ships' reckonings disagree by more than the formation is wide, which is why the plot doesn't use them.
// What is the record's: every bearing, range and time. What is ours: the sums along a chain of bearings, a station held
// until its `until` and the run back in to the centre by `rejoined` (straight), a raid straight between its plotted
// points, and wherever `as` lets a ship's own fix stand for her station. Each is said under the figure.
window.FormationPanel = (() => {
  const E = Engage, esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const FADE = 20 * 60e3;   // a mark stays on the plot for twenty minutes after its time, fading
  const hhmm = (ms, zone) => { const h = E.zoneHours(zone); return d3.utcFormat("%H%M")(new Date(ms + h * 3600e3)); };
  const colourOf = (D, pid) => { const p = (D.participants || []).find(q => q.id === pid); return p && p.colour ? `var(--c${p.colour})` : "var(--ink-2)"; };
  const markInk = m => E.hitKind(m.kind) ? "var(--hit)" : m.opposed ? "var(--japan)" : "var(--ink)";
  // words cut at a word, at most n characters, with an ellipsis (the whole entry is in the mark's tooltip)
  const clip = (w, n) => w.length <= n ? w : w.slice(0, w.lastIndexOf(" ", n - 1)).replace(/[,;:]$/, "") + "…";
  const isContact = m => /contact|radar/.test(m.kind || "");

  function mount(host, D) {
    const F = E.frame(D), Z = D.clock || "Z";
    const root = d3.select(host).append("div").attr("class", "fm");
    const ctl = root.append("div").attr("class", "fm-ctl");
    ctl.append("span").attr("class", "fm-clock-l").text("At ");
    const clock = ctl.append("output").attr("class", "fm-clock");
    const slider = ctl.append("input").attr("type", "range").attr("min", F.from).attr("max", F.to).attr("step", 60e3)
      .attr("aria-label", "The figure's clock");
    const grid = root.append("div").attr("class", "fm-grid");
    const plotBox = grid.append("div").attr("class", "fm-plot"), side = grid.append("div").attr("class", "fm-side");
    const stripBox = side.append("div").attr("class", "fm-strip"), scatBox = side.append("div").attr("class", "fm-scatter");
    const hit = F.marks.find(m => E.hitKind(m.kind));
    let t = hit ? hit.ms : F.to;

    // ---------- the scale: square root of range, out to the farthest mark
    const far = Math.max(15, ...F.marks.map(m => m.nm), ...F.routes.flatMap(r => r.pts.map(p => p.nm)));
    const RINGS = [3, 12, 25, 50, 80, 120].filter(r => r <= far * 1.05);
    const maxR = Math.max(far, RINGS[RINGS.length - 1]);

    function drawPlot() {
      const W = Math.min(plotBox.node().clientWidth || 560, 620), R = W / 2 - 30;
      const rr = d3.scaleSqrt([0, maxR], [0, R]);
      const at = (x, y) => { const n = Math.hypot(x, y), k = n ? rr(n) / n : 0; return [x * k, -y * k]; };
      plotBox.selectAll("*").remove();
      const svg = plotBox.append("svg").attr("viewBox", `0 0 ${W} ${W}`).attr("width", "100%").attr("role", "img")
        .attr("aria-label", `${F.name}: every mark by bearing and range from it, north up, range on a square-root scale`);
      const g = svg.append("g").attr("transform", `translate(${W / 2},${W / 2})`);
      RINGS.forEach(r => { g.append("circle").attr("class", "fm-ring").attr("r", rr(r)).classed("fm-ring-12", r === 12);
        g.append("text").attr("class", "fm-rl").attr("x", 3).attr("y", -rr(r) - 3).text(`${r} nm`); });
      d3.range(0, 360, 30).forEach(b => { const a = b * Math.PI / 180;
        g.append("line").attr("class", "fm-spoke").attr("x2", Math.sin(a) * R).attr("y2", -Math.cos(a) * R);
        g.append("text").attr("class", "fm-rl").attr("text-anchor", "middle").attr("x", Math.sin(a) * (R + 14)).attr("y", -Math.cos(a) * (R + 14) + 4).text(String(b).padStart(3, "0")); });
      svg.append("g").attr("transform", "translate(18,26)").attr("style", "color: var(--ink-2)").html(MAPMARKS.arrow(0, 1));
      if (F.core && F.core.nm) {
        g.append("circle").attr("class", "fm-core").attr("r", rr(F.core.nm));
      }
      g.append("path").attr("class", "fm-centre").attr("d", d3.symbol(d3.symbolCross, 50)());
      const live = g.append("g"), M = live;
      // routes: the line as plotted, faint; the head at the clock
      F.routes.forEach(r => {
        const pts = r.pts.map(p => at(p.x, p.y)), ink = r.opposed ? "var(--japan)" : (r.actor ? colourOf(D, r.actor) : "var(--ink-2)");
        const span = r.pts.filter(p => p.ms != null).map(p => p.ms), on = span.length && t >= Math.min(...span) - FADE && t <= Math.max(...span) + FADE;
        if (!on) return;
        M.append("path").attr("class", "fm-route").attr("d", d3.line()(pts)).attr("stroke", ink).attr("stroke-dasharray", r.basis === "reported" ? null : "4 3");
        const now = E.routeAt(r, t);
        if (now && r.opposed) {
          const [x, y] = at(now.x, now.y);
          M.append("path").attr("transform", `translate(${x},${y}) rotate(180)`).attr("d", d3.symbol(d3.symbolTriangle, 70)()).attr("fill", ink);
          M.append("text").attr("class", "fm-lbl").attr("x", x + 9).attr("y", y + 4).text(r.label.split(":")[0]);
        }
      });
      // stations
      F.stations.forEach(st => {
        const p = E.stationAt(st, t);
        if (!p) return;
        const [x, y] = at(p.x, p.y), c = colourOf(D, st.participant), hitHere = st.until != null && t > st.until;
        M.append("circle").attr("cx", x).attr("cy", y).attr("r", 5).attr("class", "fm-station").attr("stroke", c)
          .attr("fill", hitHere ? c : "var(--surface)").attr("stroke-dasharray", hitHere ? null : "2 1.5");
        M.append("text").attr("class", "fm-lbl fm-ship").attr("x", x + 9).attr("y", y - 6).style("fill", c)
          .text(p.on ? st.name : st.rejoined != null && t >= st.rejoined ? `${st.name}, in the formation` : `${st.name}, closing the formation`);
      });
      // marks of the last twenty minutes
      F.marks.filter(m => m.ms <= t && t - m.ms <= FADE).forEach(m => {
        const [x, y] = at(m.x, m.y), c = markInk(m), o = 1 - (t - m.ms) / (FADE * 1.25);
        const a = M.append("a").attr("href", m.cite && m.cite.href || null).attr("target", "_blank").attr("rel", "noopener");
        const mk = a.append("g").attr("transform", `translate(${x},${y})`).attr("opacity", o.toFixed(2));
        mk.append("path").attr("d", isContact(m) ? d3.symbol(d3.symbolSquare, 46)() : d3.symbol(d3.symbolCross, 80)())
          .attr("transform", isContact(m) ? null : "rotate(45)").attr("fill", isContact(m) ? "var(--surface)" : c).attr("stroke", c).attr("stroke-width", 1.4)
          .attr("stroke-dasharray", m.assumed && isContact(m) ? "2 1.5" : null);
        const right = x > R * 0.2;   // near the right edge the words run left of the mark
        mk.append("text").attr("class", "fm-lbl").attr("x", right ? -9 : 9).attr("y", 14).attr("text-anchor", right ? "end" : null).style("fill", c).text(clip(`${hhmm(m.ms, Z)} ${m.label.split(" (")[0]}`, 44));
        mk.append("title").text(`${m.label}: ${Math.round(m.brg).toString().padStart(3, "0")}°, ${m.nm.toFixed(m.nm < 10 ? 1 : 0)} nm from ${F.name}${m.assumed ? " (part of the chain assumed)" : ""}`);
      });
    }

    let sx = null;
    function drawStrip() {
      const W = stripBox.node().clientWidth || 600, H = Math.max(260, Math.min(380, W * 0.6)), m = { l: 40, r: 12, t: 10, b: 28 };
      const w = W - m.l - m.r, h = H - m.t - m.b;
      sx = d3.scaleUtc([F.from, F.to], [0, w]);
      const y = d3.scaleSqrt([0, maxR], [h, 0]);
      stripBox.selectAll("*").remove();
      const svg = stripBox.append("svg").attr("viewBox", `0 0 ${W} ${H}`).attr("width", "100%").attr("role", "img")
        .attr("aria-label", `Range from ${F.name} against time`);
      const g = svg.append("g").attr("transform", `translate(${m.l},${m.t})`);
      g.append("g").attr("class", "fm-axis").attr("transform", `translate(0,${h})`).call(d3.axisBottom(sx).ticks(Math.max(3, Math.floor(w / 80))).tickFormat(u => hhmm(+u, Z)));
      g.append("g").attr("class", "fm-axis").call(d3.axisLeft(y).tickValues(RINGS));
      g.append("text").attr("class", "fm-rl").attr("x", -34).attr("y", -1).text("nm");
      if (F.core && F.core.nm) g.append("rect").attr("class", "fm-core").attr("width", w).attr("y", y(F.core.nm)).attr("height", h - y(F.core.nm));
      const clip = v => Math.max(F.from, Math.min(F.to, v));
      F.stations.forEach(st => {
        const c = colourOf(D, st.participant), end = st.until != null ? clip(st.until) : F.to;
        const pts = [[sx(F.from), y(st.nm)], [sx(end), y(st.nm)]];
        if (st.until != null && st.rejoined != null) pts.push([sx(clip(st.rejoined)), y(0)], [sx(F.to), y(0)]);
        g.append("path").attr("class", "fm-sline").attr("d", d3.line()(pts)).attr("stroke", c).attr("stroke-width", c === "var(--ink-2)" ? 1 : 2);
      });
      const names = d3.group(F.stations.filter(st => st.until == null), st => st.nm);
      names.forEach((sts, n) => g.append("text").attr("class", "fm-lbl").attr("x", w - 2).attr("y", y(n) - 4).attr("text-anchor", "end").text(sts.map(s => s.name).join(", ")));
      F.stations.filter(st => st.until != null).forEach(st => g.append("text").attr("class", "fm-lbl fm-ship").attr("x", sx(F.from) + 4).attr("y", y(st.nm) - 5).style("fill", colourOf(D, st.participant)).text(st.name));
      F.routes.forEach(r => {
        const pts = r.pts.map((p, i) => ({ ...p, ms: p.ms ?? (r.pts.slice(i + 1).find(q => q.ms != null) || {}).ms })).filter(p => p.ms != null && p.ms >= F.from && p.ms <= F.to);
        if (pts.length < 2) return;
        g.append("path").attr("class", "fm-route").attr("d", d3.line()(pts.map(p => [sx(p.ms), y(p.nm)])))
          .attr("stroke", r.opposed ? "var(--japan)" : (r.actor ? colourOf(D, r.actor) : "var(--ink-2)")).attr("stroke-dasharray", r.basis === "reported" ? null : "4 3");
      });
      F.marks.filter(mk => mk.ms >= F.from && mk.ms <= F.to).forEach(mk => {
        const c = markInk(mk), a = g.append("a").attr("href", mk.cite && mk.cite.href || null).attr("target", "_blank").attr("rel", "noopener");
        a.append("path").attr("transform", `translate(${sx(mk.ms)},${y(mk.nm)})${isContact(mk) ? "" : " rotate(45)"}`)
          .attr("d", isContact(mk) ? d3.symbol(d3.symbolSquare, 36)() : d3.symbol(d3.symbolCross, 60)())
          .attr("fill", isContact(mk) ? "var(--surface)" : c).attr("stroke", c).attr("stroke-width", 1.3)
          .append("title").text(`${hhmm(mk.ms, Z)} ${mk.label}: ${Math.round(mk.brg).toString().padStart(3, "0")}°, ${mk.nm.toFixed(mk.nm < 10 ? 1 : 0)} nm`);
      });
      const cur = g.append("line").attr("class", "fm-cursor").attr("y2", h);
      g.append("rect").attr("width", w).attr("height", h).attr("fill", "transparent").style("cursor", "ew-resize")
        .on("pointermove pointerdown", ev => { if (ev.type === "pointermove" && ev.pointerType !== "mouse" && !ev.buttons) return; set(+sx.invert(Math.max(0, Math.min(w, d3.pointer(ev)[0])))); });
      stripBox.node()._cursor = cur;
    }

    // ---------- where each ship put herself: the moment most of the formation's ships wrote a fix in the span
    function drawScatter() {
      const times = Object.values(D.tracks || {}).flat().map(q => E.T(q.utc)).filter(u => u >= F.from && u <= F.to);
      const counts = d3.rollups(times, v => v.length, u => u).sort((a, b) => b[1] - a[1]);
      scatBox.selectAll("*").remove();
      if (!counts.length) return;
      const when = counts[0][0], S = E.fixScatter(D, when);
      if (!S || S.ships.length < 3) return;
      const W = Math.min(scatBox.node().clientWidth || 320, 360), H = W * 0.78;
      const ext = Math.max(4, ...S.ships.map(s => Math.max(Math.abs(s.x), Math.abs(s.y)))) * 1.25;
      const k = Math.min(W, H) / 2 / ext, cx = W / 2, cy = H / 2;
      scatBox.append("h3").text(`Where each ship's own record put her at ${hhmm(when, Z)}`);
      const svg = scatBox.append("svg").attr("viewBox", `0 0 ${W} ${H}`).attr("width", "100%").style("max-width", `${W}px`).attr("role", "img")
        .attr("aria-label", "Each ship's own fix round the centre's position");
      svg.append("circle").attr("class", "fm-core").attr("cx", cx).attr("cy", cy).attr("r", (F.core && F.core.nm || 3) * k);
      svg.append("path").attr("class", "fm-centre").attr("transform", `translate(${cx},${cy})`).attr("d", d3.symbol(d3.symbolCross, 40)());
      S.ships.forEach(s => {
        const x = cx + s.x * k, y = cy - s.y * k;
        const a = svg.append("a").attr("href", s.cite && s.cite.href || null).attr("target", "_blank").attr("rel", "noopener");
        a.append("circle").attr("cx", x).attr("cy", y).attr("r", 3.2).attr("fill", colourOf(D, s.id));
        a.append("text").attr("class", "fm-lbl fm-small").attr("x", x + 5).attr("y", y - 4).text(s.name);
      });
      // labels that would overlap move down, one line at a time; one too near the right edge runs left of its dot
      const placed = [];
      svg.selectAll("text.fm-lbl").each(function () {
        const el = d3.select(this), b = this.getBBox();
        if (b.x + b.width > W - 2) el.attr("text-anchor", "end").attr("x", +el.attr("x") - 10);
        let bb = this.getBBox();
        for (let i = 0; i < 6 && placed.some(o => bb.x < o.x + o.width && o.x < bb.x + bb.width && bb.y < o.y + o.height && o.y < bb.y + bb.height); i++) {
          el.attr("y", +el.attr("y") + 11); bb = this.getBBox();
        }
        placed.push(bb);
      });
      const c = (D.positions || []).find(p => p.id === F.centre);
      mapMarks(svg, ([px, py]) => [c.lon + (px - cx) / k / 60 / Math.cos(c.lat * Math.PI / 180), c.lat - (py - cy) / k / 60], W, H, { units: ["nm"], max: W * 0.3 });
      const nm = id => (S.ships.find(s => s.id === id) || {}).name;
      scatBox.append("p").attr("class", "schem-note").html(`The shaded circle is the formation as drawn in the plot, round ${esc(F.name)}'s own position. The ships' noon positions, each worked out by its own navigator, spread over ${S.far.nm.toFixed(0)} miles (${esc(nm(S.far.a))} to ${esc(nm(S.far.b))}): more than the formation's width, so the plot places nothing by them. Each dot opens the page it was read from.`);
    }

    function set(v) {
      t = Math.max(F.from, Math.min(F.to, Math.round(v / 60e3) * 60e3));
      clock.text(`${hhmm(t, Z)} ${Z}`);
      slider.property("value", t);
      drawPlot();
      const cur = stripBox.node()._cursor;
      if (cur && sx) cur.attr("x1", sx(t)).attr("x2", sx(t));
    }
    slider.on("input", ev => set(+ev.target.value));
    root.append("p").attr("class", "schem-note").html(`${esc(F.note)} Range is drawn on a square-root scale, so the rings are not evenly spaced. A station is where the ship was ordered to be (dashed), held until the record says otherwise; after she was hit Haynsworth's run back in is drawn straight, and a raid moves straight between the points the plot gives it. A square is a radar contact, a cross a plane shot down or a hit (red); each opens the page it was read from, and stays on the plot for twenty minutes, fading. Times are zone ${esc(Z)}.`);
    const all = () => { drawStrip(); drawScatter(); set(t); };
    all();
    let lastW = host.clientWidth;
    new ResizeObserver(() => { if (host.clientWidth !== lastW) { lastW = host.clientWidth; all(); } }).observe(host);
  }
  return { applies: D => !!D.formation, panel: { id: "formation", heading: "The formation, from its centre",
    intro: "Every ship, raid and splash drawn by the bearing and range the records give from the group's centre, the way the fighter director plotted them, with range from the centre against time beneath. Move the clock with the slider or along the chart.", mount } };
})();
