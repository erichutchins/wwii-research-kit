// Japanese position codes explainer: the kana grid (reference/jgrid/key.yml), one sequence of 45 kana lettering the
// 20' columns and rows, drawn over the sea with the anchors that test it (reference/jgrid/anchors.csv). The decoding is
// tools/jgrid.py's, done again here; method and evidence in guides/JAPANESE-GRID.md.

let RULER = null;   // scalebar.js
const AREAS = [
  { area: "formosa", name: "Formosa 1944", color: "var(--series-track)", box: [[120.4, 14.2], [129.4, 25.0]] },
  { area: "leyte", name: "Philippines 1944", color: "var(--series-attack)", box: [[120.4, 11.6], [127.4, 15.8]] },
  { area: "okinawa", name: "Okinawa 1945", color: "var(--series-air)", box: [[127.6, 25.4], [132.6, 29.6]] },
];
const BY_AREA = Object.fromEntries(AREAS.map(a => [a.area, a]));
const EXTENT = [[116, 4], [137, 35]];   // where the grid is drawn
const TESTED = new Set(["firm", "second-hand"]);

// Where the flight itself put a contact (sortie pages of JACAR C13120398700), for the chart boxes it can be
// checked against: the "How far to trust the chart" table in guides/JAPANESE-GRID.md
const FLIGHT = {
  F1: { lonlat: [123.12, 22.92], text: "F13's track sketch: about 140 nm out on its 064° line" },
  F8: { lonlat: [123.53, 22.12], text: "F18 on its 085° line at 0045" },
  F2: { lonlat: [125.50, 22.10], text: "F19's own signal at 0100: N22°06′ E125°30′" },
  F11: { lonlat: [125.22, 18.58], text: "KEA95: end of its 129° 290 nm leg, plus the 50 km radar range" },
  M5: { lonlat: [127.00, 13.17], text: "KEA95's track sketch: \"E127° N13°10′\" at 0325" },
};

const deg = t => { const [d, m] = t.slice(0, -1).split("-"); const v = +d + +m / 60; return /[SW]$/.test(t) ? -v : v; };
const dm = (v, p) => `${Math.floor(v + 1e-9)}°${String(Math.round((v + 1e-9) % 1 * 60)).padStart(2, "0")}′${p}`;
const nm = (a, b) => d3.geoDistance(a, b) * 3440.1;
const mod = (a, n) => ((a % n) + n) % n;

// ── Decoding (as tools/jgrid.py squares) ──────────────────────────────────────
let KEY, SEQ, SIDE, PERIOD;
// Every square a code can name, [{s, w}] (south-west corners); `near` [lon, lat] picks the nearest repeat
function squares(code, grid = "aircraft", near = null) {
  const g = KEY.grids[grid];
  const [block, col, row] = grid === "ship" ? [code[0], code[1], code[2]] : [code[4], code[0], code[1]];
  if (!col || !row || !SEQ.includes(col) || !SEQ.includes(row)) return [];
  const w0 = deg(g.column_origin) + SEQ.indexOf(col) * SIDE, s0 = deg(g.row_origin) - SEQ.indexOf(row) * SIDE;
  if (near) return [{ w: w0 + Math.round((near[0] - SIDE / 2 - w0) / PERIOD) * PERIOD,
                      s: s0 + Math.round((near[1] - SIDE / 2 - s0) / PERIOD) * PERIOD }];
  const b = KEY.blocks[block];
  const [lo1, hi1] = b ? [b.west, b.east] : [120, 135], [lo2, hi2] = b ? [b.south, b.north] : [0, 45];
  const out = [];
  for (let i = -12; i < 12; i++) for (let j = -6; j < 6; j++) {
    const w = w0 + i * PERIOD, s = s0 + j * PERIOD;
    if (w >= lo1 - 1e-9 && w < hi1 - 1e-9 && s >= lo2 - 1e-9 && s < hi2 - 1e-9) out.push({ w, s });
  }
  return out.sort((a, b) => a.s - b.s);
}
// The kana of the column and row a point lies in, on the aircraft code's placement
const colAt = lon => SEQ[mod(Math.floor((lon - deg(KEY.grids.aircraft.column_origin)) / SIDE + 1e-9), SEQ.length)];
const rowAt = lat => SEQ[mod(-Math.floor((lat - deg(KEY.grids.aircraft.row_origin)) / SIDE + 1e-9), SEQ.length)];
const splitCode = text => text.replace(/[\s「」()（）]/g, "");

// ── Page ──────────────────────────────────────────────────────────────────────
const state = { view: "all", probe: null };
let LAND, ANCHORS = [], proj, path, zoom, k = 1;
const svg = d3.select("#map"), tip = document.getElementById("tip");
const SOURCE_URL = s => {
  const m = /^jacar:(C\d+)$/.exec(s);
  if (m) return `https://www.jacar.archives.go.jp/das/image/${m[1]}`;
  if (/^sosho:/.test(s)) return "https://www.nids.mod.go.jp/military_history_search/";
  return null;
};
const SOURCE_NAME = s => /^sosho:0*(\d+)/.test(s) ? `戦史叢書 vol. ${/^sosho:0*(\d+)/.exec(s)[1]}` : s.replace(/^jacar:/, "JACAR ");

Promise.all([
  d3.text(REFERENCE + "jgrid/key.yml"), d3.csv(REFERENCE + "jgrid/anchors.csv"),
  d3.json("https://cdn.jsdelivr.net/npm/world-atlas@2/land-50m.json"),
]).then(([keyText, anchors, world]) => {
  KEY = jsyaml.load(keyText);
  SEQ = [...KEY.sequence]; SIDE = KEY.square_minutes / 60; PERIOD = KEY.period_degrees;
  LAND = topojson.feature(world, world.objects.land);
  ANCHORS = anchors.filter(a => a.lat && BY_AREA[a.area]).map(a => {
    const lonlat = [+a.lon, +a.lat], ambiguous = a.code.includes(" or ") || a.code[0] === "?";
    const sq = ambiguous ? null : squares(a.code, "aircraft", lonlat)[0] || null;
    let off = null;
    if (sq) {
      const dlat = Math.max(sq.s - lonlat[1], 0, lonlat[1] - sq.s - SIDE) * 60;
      const dlon = Math.max(sq.w - lonlat[0], 0, lonlat[0] - sq.w - SIDE) * 60 * Math.cos(lonlat[1] * Math.PI / 180);
      off = Math.hypot(dlat, dlon);
    }
    return { ...a, lonlat, ambiguous, sq, off, tested: TESTED.has(a.status), flight: FLIGHT[a.id] };
  });
  buildControls();
  buildSequence();
  new ResizeObserver(() => render()).observe(document.querySelector(".map-wrap"));
  document.getElementById("probe").addEventListener("input", () => probe());
  document.getElementById("probe-grid").addEventListener("change", () => probe());
  probe();
  fromQuery();
});

// jgrid.html?code=メキ三ツ (the glossary's card on a kana code): the code in the probe, decoded and drawn
function fromQuery() {
  const code = (new URLSearchParams(location.search).get("code") || "").trim();
  if (!code) return;
  document.getElementById("probe").value = code;
  document.getElementById("probe-grid").value = "aircraft";
  probe();
}

function buildControls() {
  const opts = [{ area: "all", name: "All areas" }, ...AREAS];
  d3.select("#area-seg").selectAll("button").data(opts).join("button")
    .html(d => d.color ? `<span class="swatch" style="background:${d.color}"></span>${d.name}` : d.name)
    .on("click", (e, d) => { state.view = d.area; render(); });
  d3.select("#zin").on("click", () => svg.transition().call(zoom.scaleBy, 1.6));
  d3.select("#zout").on("click", () => svg.transition().call(zoom.scaleBy, 1 / 1.6));
  d3.select("#zreset").on("click", () => svg.transition().call(zoom.transform, d3.zoomIdentity));
}

const rect = (w, s, e, n) => ({ type: "Polygon", coordinates: [[[w, s], [w, n], [e, n], [e, s], [w, s]]] });

function render() {
  const box = document.querySelector(".map-wrap").getBoundingClientRect(), W = box.width, H = box.height;
  d3.selectAll("#area-seg button").attr("aria-pressed", d => d.area === state.view);
  svg.attr("viewBox", `0 0 ${W} ${H}`);
  const focus = state.view === "all" ? [[119.6, 11.6], [132.6, 30.6]] : BY_AREA[state.view].box;
  proj = d3.geoMercator().fitExtent([[34, 26], [W - 56, H - 56]],
    { type: "MultiPoint", coordinates: [focus[0], focus[1], [focus[0][0], focus[1][1]], [focus[1][0], focus[0][1]]] });
  path = d3.geoPath(proj);
  svg.selectAll("*").remove();
  const g = svg.append("g");
  g.append("path").datum(LAND).attr("class", "land").attr("d", path);
  g.append("path").datum(d3.geoGraticule().extent(EXTENT).step([1, 1])()).attr("class", "graticule").attr("d", path);
  // The 20' lines and the letters of every column and row; scaleMarks keeps the letters at the view's top and left
  const [x0, y0] = proj([EXTENT[0][0], EXTENT[1][1]]), [x1, y1] = proj([EXTENT[1][0], EXTENT[0][1]]);
  const cols = d3.range(EXTENT[0][0], EXTENT[1][0], SIDE), rows = d3.range(EXTENT[0][1], EXTENT[1][1], SIDE);
  const grid = g.append("g").attr("class", "grid").style("--c", "var(--series-track)");
  grid.selectAll("line.v").data(cols).join("line").attr("class", "v")
    .attr("x1", d => proj([d, 0])[0]).attr("x2", d => proj([d, 0])[0]).attr("y1", y0).attr("y2", y1);
  grid.selectAll("line.h").data(rows).join("line").attr("class", "h")
    .attr("y1", d => proj([120, d])[1]).attr("y2", d => proj([120, d])[1]).attr("x1", x0).attr("x2", x1);
  const edge = g.append("g").attr("class", "edge").style("--c", "var(--series-track)");
  edge.selectAll("text.ec").data(cols).join("text").attr("class", "ec")
    .attr("x", d => proj([d + SIDE / 2, 0])[0]).text(d => colAt(d + SIDE / 2));
  edge.selectAll("text.er").data(rows).join("text").attr("class", "er")
    .attr("y", d => proj([120, d + SIDE / 2])[1]).text(d => rowAt(d + SIDE / 2));
  g.append("g").attr("class", "cells").style("--c", "var(--series-track)");
  // Degree labels along the focus box's south and west edges
  const lab = g.append("g").attr("class", "deg");
  const step = proj([121, 20])[0] - proj([120, 20])[0] < 40 ? 2 : 1;
  for (let lon = Math.ceil(focus[0][0] / step) * step; lon <= focus[1][0]; lon += step)
    lab.append("text").attr("x", proj([lon, focus[0][1]])[0]).attr("y", proj([lon, focus[0][1]])[1]).attr("dy", "1.2em").attr("text-anchor", "middle").text(`${lon}°E`);
  for (let lat = Math.ceil(focus[0][1]); lat <= focus[1][1]; lat++)
    lab.append("text").attr("x", proj([focus[0][0], lat])[0]).attr("y", proj([focus[0][0], lat])[1]).attr("dx", "-0.3em").attr("dy", "0.35em").attr("text-anchor", "end").text(`${lat}°N`);
  // The large blocks the chart used at Leyte shows
  const blocks = g.append("g");
  for (const [name, b] of Object.entries(KEY.blocks)) {
    blocks.append("path").attr("class", "block").attr("d", path(rect(b.west, b.south, b.east, b.north)));
    const [x, y] = proj([b.west + 0.3, b.north - 0.3]);
    blocks.append("text").attr("class", "block-label").attr("x", x).attr("y", y).attr("dy", "0.8em").text(`block ${name}`);
  }

  g.append("g").attr("class", "hotsq");
  const anchors = ANCHORS.filter(a => state.view === "all" || a.area === state.view);
  const fl = anchors.filter(a => a.flight);
  g.append("g").selectAll("line").data(fl).join("line").attr("class", "miss")
    .attr("x1", d => proj(d.lonlat)[0]).attr("y1", d => proj(d.lonlat)[1])
    .attr("x2", d => proj(d.flight.lonlat)[0]).attr("y2", d => proj(d.flight.lonlat)[1]);
  g.append("g").selectAll("circle.flight").data(fl).join("circle").attr("class", "flight")
    .attr("cx", d => proj(d.flight.lonlat)[0]).attr("cy", d => proj(d.flight.lonlat)[1])
    .on("mousemove", (e, d) => showFlightTip(e, d)).on("mouseleave", hideTip);
  g.append("g").selectAll("circle.anchor").data(anchors).join("circle")
    .attr("class", d => `anchor${d.tested ? "" : " open"}${d.status === "conflict" ? " conflict" : ""}`)
    .style("--c", d => BY_AREA[d.area].color)
    .attr("cx", d => proj(d.lonlat)[0]).attr("cy", d => proj(d.lonlat)[1])
    .on("mousemove", (e, d) => { showTip(e, d); hot(d); }).on("mouseleave", () => { hideTip(); hot(null); })
    .on("click", (e, d) => { const u = SOURCE_URL(d.source); if (u) window.open(u, "_blank", "noopener"); });

  g.append("g").attr("class", "probe");

  k = 1;
  zoom = d3.zoom().scaleExtent([1, 30]).on("zoom", e => {
    (RULER = RULER || scaleBar(svg.node().parentNode, { units: ["nm"] })).update(p => proj.invert(e.transform.invert(p)));   // the distance ruler
    k = e.transform.k; g.attr("transform", e.transform); scaleMarks();
  });
  svg.call(zoom);
  (RULER = RULER || scaleBar(svg.node().parentNode, { units: ["nm"] })).update(p => proj.invert(d3.zoomTransform(svg.node()).invert(p)));   // on load
  drawProbe();
}

// Keep marks the same size on screen as the map zooms; the edge letters follow the view's top and left edges, and
// each square in view is labelled with its two kana once it is big enough
function scaleMarks() {
  const g = svg.select("g"), t = d3.zoomTransform(svg.node());
  const side = Math.abs(proj([125, 20 + SIDE])[1] - proj([125, 20])[1]) * k;
  g.selectAll(".land, .graticule").style("stroke-width", 0.6 / k);
  g.selectAll(".block").style("stroke-width", 1.2 / k);
  g.selectAll(".grid line").style("stroke-width", 0.5 / k).style("display", side > 7 ? null : "none");
  const [left, top] = t.invert([0, 0]);
  g.selectAll(".edge text").style("font-size", `${Math.min(14, Math.max(9, side * 0.7)) / k}px`)
    .style("stroke-width", `${3 / k}px`).style("display", side > 9 ? null : "none");
  g.selectAll(".edge text.ec").attr("y", top + 10 / k);
  g.selectAll(".edge text.er").attr("x", left + 10 / k);
  g.selectAll(".deg text").style("font-size", `${13 / k}px`);
  g.selectAll(".block-label").style("font-size", `${13 / k}px`).style("stroke-width", `${3 / k}px`);
  g.selectAll("circle.anchor").attr("r", 4.5 / k).style("stroke-width", 1.5 / k);
  g.selectAll("circle.flight").attr("r", 3 / k).style("stroke-width", 1.2 / k);
  g.selectAll("line.miss").style("stroke-width", 1.2 / k);
  g.selectAll(".hotsq path, .probe path").style("stroke-width", 2.5 / k);
  // The squares in view, labelled when there is room
  const cells = [];
  if (side > 30) {
    const vb = svg.node().viewBox.baseVal;
    const [lonA, latA] = proj.invert(t.invert([0, vb.height])), [lonB, latB] = proj.invert(t.invert([vb.width, 0]));
    for (let w = Math.floor(lonA / SIDE) * SIDE; w < lonB; w += SIDE)
      for (let s = Math.floor(latA / SIDE) * SIDE; s < latB; s += SIDE)
        cells.push({ code: colAt(w + SIDE / 2) + rowAt(s + SIDE / 2), at: [w + SIDE / 2, s + SIDE / 2] });
  }
  g.select(".cells").selectAll("text").data(cells).join("text").attr("class", "cl")
    .attr("x", d => proj(d.at)[0]).attr("y", d => proj(d.at)[1]).text(d => d.code)
    .style("font-size", `${Math.min(16, side * 0.3) / k}px`);
}

// The square an anchor's code names, while the pointer is on it
function hot(a) {
  const hg = svg.select(".hotsq");
  hg.selectAll("*").remove();
  if (!a || !a.sq) return;
  hg.append("path").style("--c", BY_AREA[a.area].color).attr("d", path(rect(a.sq.w, a.sq.s, a.sq.w + SIDE, a.sq.s + SIDE)));
  scaleMarks();
}

const STATUS = {
  "firm": "code and position both from the record: tested",
  "second-hand": "position from a war history or a later conversion: tested",
  "approximate": "position given only as \"about\": not tested",
  "dead-reckoned": "position dead-reckoned along the search line: not tested",
  "uncertain-reading": "a kana hard to read: not tested",
  "conflict": "code and position disagree: not tested",
};

function showTip(e, a) {
  const sq = a.sq;
  tip.innerHTML = `<div class="v">${a.code} <span class="k">${a.id}</span></div>` +
    `<div class="k">${BY_AREA[a.area].name} · ${a.date}${a.time ? " " + a.time : ""}</div>` +
    `<div class="m">${a.stated}</div>` +
    `<div class="m">Measured ${dm(a.lonlat[1], "N")} ${dm(a.lonlat[0], "E")}</div>` +
    (sq ? `<div class="m">${a.code.slice(0, 2)}: ${dm(sq.s, "N")}–${dm(sq.s + SIDE, "N")}, ${dm(sq.w, "E")}–${dm(sq.w + SIDE, "E")}</div>` : "") +
    (a.off != null ? `<div class="m">${a.off < 0.5 ? "Inside the square its code names" : `${a.off.toFixed(0)} nm outside the square its code names`}</div>` : "") +
    `<div class="k">${STATUS[a.status] || a.status}</div>` +
    (a.flight ? `<div class="m">The flight put it ${nm(a.lonlat, a.flight.lonlat).toFixed(0)} nm away: ${a.flight.text}</div>` : "") +
    (a.note ? `<div class="i">${a.note}</div>` : "") +
    `<div class="i">${SOURCE_NAME(a.source)}${a.page ? " " + a.page : ""}${SOURCE_URL(a.source) ? " · click to open" : ""}</div>`;
  place(e);
}
function showFlightTip(e, a) {
  tip.innerHTML = `<div class="v">${a.code}, by the flight's own account</div>` +
    `<div class="k">${a.flight.text}</div><div class="m">${nm(a.lonlat, a.flight.lonlat).toFixed(0)} nm from where the chart plots it (${a.id})</div>`;
  place(e);
}
function place(e) {
  tip.style.display = "block";
  const r = tip.getBoundingClientRect();
  tip.style.left = `${Math.min(e.clientX + 14, innerWidth - r.width - 8)}px`;
  tip.style.top = `${Math.min(e.clientY + 14, innerHeight - r.height - 8)}px`;
}
function hideTip() { tip.style.display = "none"; }

// ── Decoder ───────────────────────────────────────────────────────────────────
function probe() {
  const out = document.getElementById("probe-out"), grid = document.getElementById("probe-grid").value;
  const code = splitCode(document.getElementById("probe").value);
  state.probe = null;
  if (code.length < (grid === "ship" ? 3 : 2)) {
    out.innerHTML = `<span class="muted">Type at least ${grid === "ship"
      ? "the block and the two kana, e.g. <span class=\"mono\">ヘメキ55</span>"
      : "the two kana, e.g. <span class=\"mono\">ホク三テへ</span>"}.</span>`;
    drawProbe(); return;
  }
  const [block, col, row, rest] = grid === "ship"
    ? [code[0], code[1], code[2], code.slice(3)] : [code[4] || "", code[0], code[1], code.slice(2, 4)];
  const found = squares(code, grid);
  state.probe = { found };
  const known = c => SEQ.includes(c) ? "" : ` <span class="muted">(${c} is not in the sequence)</span>`;
  const anatomy = grid === "ship"
    ? `<span class="muted">${block}</span><span class="a">${col}</span><span class="b">${row}</span><span class="c">${rest}</span>`
    : `<span class="a">${col}</span><span class="b">${row}</span><span class="c">${rest}</span><span class="muted">${block}</span>`;
  const b = KEY.blocks[block];
  const blockText = b ? `${block}: ${b.south}°–${b.north}°N, ${b.west}°–${b.east}°E`
    : block ? `${block}: not known` : `<span class="muted">none: each 15° repeat of the rows from the equator to 45°N</span>`;
  out.innerHTML = `<div class="anatomy">${anatomy}</div><table><tbody>` +
    `<tr><td>Column ${col}</td><td>${found.length ? `<b>${dm(found[0].w, "E")}</b> to ${dm(found[0].w + SIDE, "E")}` : ""}${known(col)}</td></tr>` +
    `<tr><td>Row ${row}</td><td>${found.map(q => `<b>${dm(q.s, "N")}</b> to ${dm(q.s + SIDE, "N")}`).join("; or ")}${known(row)}</td></tr>` +
    `<tr><td>Block</td><td>${blockText}</td></tr>` +
    (found.length ? `<tr><td>Square</td><td>${found.map(q => `centre ${dm(q.s + SIDE / 2, "N")} ${dm(q.w + SIDE / 2, "E")}`).join("; or ")}, about 20 × 19 nm</td></tr>` : "") +
    `<tr><td>${rest || "—"}</td><td class="muted">the point within the square: not decoded</td></tr></tbody></table>`;
  drawProbe();
}
function drawProbe() {
  const pg = svg.select(".probe");
  if (pg.empty()) return;
  pg.selectAll("*").remove();
  for (const q of state.probe?.found || [])
    pg.append("path").style("--c", "var(--series-attack)").attr("d", path(rect(q.w, q.s, q.w + SIDE, q.s + SIDE)));
  scaleMarks();
}

// ── The sequence ──────────────────────────────────────────────────────────────
function buildSequence() {
  const g = KEY.grids.aircraft, c0 = deg(g.column_origin), r0 = deg(g.row_origin);
  const colOf = i => 120 + mod(c0 + i * SIDE - 120, PERIOD), rowOf = i => 5 + mod(r0 - i * SIDE - 5, PERIOD);
  d3.select("#seq").selectAll("span").data(SEQ).join("span").attr("class", "lt")
    .attr("title", (d, i) => `${d}: column from ${dm(colOf(i), "E")}, row from ${dm(rowOf(i), "N")} (and every 15°)`)
    .html((d, i) => `<b>${d}</b><small>${dm(colOf(i), "E")}</small><small>${dm(rowOf(i), "N")}</small>`);
}
