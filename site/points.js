// points.html: the 1945 discharge scores. The rules and the steps are the sources' (each step names its page); a count is
// worked out from the dates typed in, in the reader's browser, and goes nowhere else.
(() => {
  const $ = id => document.getElementById(id);
  const D = s => new Date(s + "T00:00:00Z");
  const day = d => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const START = D("1945-05-01"), END = D("1946-05-01");
  const SVC = {
    army: { name: "the Army", from: "1940-09-16", steps: [
      ["1945-05-12", 85, "Sparrow, p. 314"], ["1945-09-02", 80, "Sparrow, pp. 94–95"], ["1945-10-01", 70, "Sparrow, pp. 96, 351"],
      ["1945-11-01", 60, "Sparrow, pp. 96, 351"], ["1945-12-01", 55, "Sparrow, p. 352: or four years' service, or three children"],
      ["1945-12-31", 50, "Sparrow, p. 353: or three and a half years' service"]] },
    navy: { name: "the Navy", from: "1939-09-01", steps: [
      ["1945-08-15", 44, "All Hands, September 1945, p. 4"], ["1945-11-01", 41, "All Hands, November 1945, p. 64"],
      ["1945-12-01", 38, "All Hands, December 1945, p. 72"], ["1945-12-15", 37, "All Hands, December 1945, p. 72"],
      ["1946-01-01", 36, "All Hands, December 1945, p. 72"], ["1946-01-15", 35, "All Hands, January 1946, p. 62"],
      ["1946-02-02", 34, "All Hands, January 1946, p. 62"], ["1946-02-15", 33, "All Hands, February 1946, p. 64"],
      ["1946-03-02", 32, "All Hands, February 1946, p. 64"], ["1946-04-02", 30, "All Hands, February 1946, p. 64"]] },
    usmc: { name: "the Marine Corps", from: "1940-09-16", last: "1945-12-31", steps: [
      ["1945-08-15", 85, "All Hands, September 1945, p. 72"], ["1945-09-12", 70, "Yank, 5 October 1945; All Hands, October 1945, p. 69"]] },
    uswr: { name: "the Marine Corps", from: "1940-09-16", last: "1945-12-31", steps: [
      ["1945-08-15", 25, "All Hands, September 1945, p. 72; unchanged in October, p. 69"]] },
  };
  // months from a to b as a number: whole months, and the days left over as a part of one
  function months(a, b) {
    if (!a || !b || b <= a) return 0;
    let n = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth();
    const at = k => new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + k, a.getUTCDate()));
    if (at(n) > b) n -= 1;
    return n + (b - at(n)) / (at(n + 1) - at(n));
  }
  const later = (a, b) => (a > b ? a : b), sooner = (a, b) => (a < b ? a : b);
  const read = id => ($(id).value ? D($(id).value) : null);
  const whole = id => Math.max(0, Math.floor(+$(id).value || 0));

  // the sum at a day, as rows of [what, how many, points each, points]
  function count(svc, on) {
    const s = SVC[svc], from = D(s.from), start = read("in"), over = read("over"), back = read("back");
    // the Army and the Marine Corps counted to a fixed day; the Navy went on counting
    const to = svc === "army" ? D(on < D("1945-09-02") ? "1945-05-12" : "1945-09-02")
      : svc === "navy" ? on : D(on < D("1945-09-12") ? "1945-05-12" : "1945-09-01");
    const part = svc === "navy" ? Math.floor : Math.ceil;
    const served = start ? part(months(later(start, from), to)) : 0;
    const away = over ? part(months(later(later(over, start || over), from), back ? sooner(back, to) : to)) : 0;
    if (svc === "navy") {
      const born = read("born"), age = born ? Math.round(months(born, on) / 12) : 0;
      const rows = [["Years of age, to the nearest birthday", age, "½", age / 2], ["Full months of active duty", served, "½", served / 2],
        ["Dependents", +$("deps").value ? "yes" : "none", "10", +$("deps").value]];
      if (on >= D("1945-09-15")) rows.push(["Full months outside the United States", away, "¼", away / 4]);
      return { rows, to, served, total: rows.reduce((n, r) => n + r[3], 0) };
    }
    const kids = Math.min(3, whole("kids")), stars = whole("stars");
    const rows = [["Months in the service", served, "1", served], ["Months overseas", away, "1", away],
      ["Decorations and battle stars", stars, "5", stars * 5], ["Children under 18, up to three", kids, "12", kids * 12]];
    return { rows, to, served, total: rows.reduce((n, r) => n + r[3], 0) };
  }
  const line = (svc, on) => { const s = SVC[svc].steps.filter(([d]) => D(d) <= on); return s.length ? s[s.length - 1][1] : null; };
  const show = n => { const w = Math.floor(n), f = { 0: "", 0.25: "¼", 0.5: "½", 0.75: "¾" }[n - w]; return (w || !f ? w : "") + f; };

  // the first day the score, or the Army's other rules of December 1945, let him or her go
  function first(svc) {
    const start = read("in");
    for (let t = D(SVC[svc].steps[0][0]); t < END; t = new Date(+t + 864e5)) {
      if (SVC[svc].last && t > D(SVC[svc].last)) break;
      const c = count(svc, t), need = line(svc, t);
      if (c.total >= need) return { on: t, c, need };
      if (svc !== "army" || !start) continue;
      const yrs = months(start, t) / 12;
      if (t >= D("1945-12-01") && whole("kids") >= 3) return { on: t, c, need, why: "three children" };
      if (t >= D("1945-12-31") && yrs >= 3.5) return { on: t, c, need, why: "three and a half years' service" };
      if (t >= D("1945-12-01") && yrs >= 4) return { on: t, c, need, why: "four years' service" };
    }
    return null;
  }

  function draw() {
    const svc = $("svc").value, s = SVC[svc], who = svc === "uswr" ? "she" : "he", Who = svc === "uswr" ? "She" : "He";
    document.querySelectorAll("[data-for]").forEach(el => { el.hidden = !el.dataset.for.split(" ").includes(svc); });
    const end = s.last ? D(s.last) : END, stop = new Date(+END - 864e5);
    const hit = first(svc), at = hit ? hit.on : s.last ? D(s.last) : stop, c = count(svc, at);
    const never = !read("in");
    $("verdict").textContent = never ? "Put in the day of going on active duty."
      : !hit ? `${show(c.total)} points${svc === "navy" ? ` by ${day(at)}` : ""}: short of every score on this chart, which stops at the last one read.`
      : hit.why ? `${show(c.total)} points, short of ${hit.need}, but from ${day(hit.on)} ${who} could go on ${hit.why}.`
      : `${show(c.total)} points on ${day(hit.on)}, when ${hit.need} was enough. From that day ${who} could be discharged.`;
    $("sum").innerHTML = never ? "" : `<table><thead><tr><th>Counted to ${day(c.to)}</th><th>How many</th><th>Points each</th><th>Points</th></tr></thead><tbody>${
      c.rows.map(r => `<tr><td>${r[0]}</td><td class="num">${r[1]}</td><td class="num">${r[2]}</td><td class="num">${show(r[3])}</td></tr>`).join("")}<tr><td><b>The score</b></td><td></td><td></td><td class="num"><b>${show(c.total)}</b></td></tr></tbody></table>`;
    $("how").textContent = {
      army: "Part of a month is counted as a whole one, as the Marine Corps did on the same count. For the Army that is inferred: its statement of the plan doesn't say, but it fits rosters checked against their men's dates.",
      navy: "Only full months count, and points are not rounded up (All Hands, September 1945, p. 70). The score grows with each month.",
      usmc: "Part of a month counts as a whole one (All Hands, September 1945, p. 72). Counted to 12 May 1945 at first, and then to 1 September.",
      uswr: "Part of a month counts as a whole one (All Hands, September 1945, p. 72). Counted to 12 May 1945 at first, and then to 1 September.",
    }[svc];

    // the chart: the score needed as a falling line, the count as a dashed one
    const fig = $("count-fig"), cs = getComputedStyle(fig), W = fig.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const H = 300, L = 30, R = 12, T = 16, B = 26, narrow = W < 560;
    const own = [];
    if (!never) for (let t = D(s.steps[0][0]); t <= (s.last ? end : stop); t = new Date(+t + 864e5)) own.push([t, count(svc, t).total]);
    const vals = [...s.steps.map(x => x[1]), ...own.map(x => x[1])];
    const x = d3.scaleUtc([START, END], [L, W - R]), y = d3.scaleLinear([Math.max(0, d3.min(vals) - 6), d3.max(vals) + 6], [H - B, T]);
    const svg = d3.select("#chart").attr("viewBox", `0 0 ${W} ${H}`).attr("height", H);
    svg.selectAll("*").remove();
    y.ticks(6).forEach(v => {
      svg.append("line").attr("class", "gridline").attr("x1", L).attr("x2", W - R).attr("y1", y(v)).attr("y2", y(v));
      svg.append("text").attr("class", "axis-lbl").attr("x", L - 6).attr("y", y(v) + 4).attr("text-anchor", "end").text(v);
    });
    d3.utcMonth.range(START, END).forEach((m, i) => {
      if (narrow && i % 3) return;
      svg.append("text").attr("class", "axis-lbl").attr("x", x(m)).attr("y", H - 6)
        .text(d3.utcFormat("%b")(m) + (i === 0 || m.getUTCMonth() === 0 || narrow ? d3.utcFormat(" %Y")(m) : ""));
    });
    const pts = s.steps.flatMap(([d, v], i) => (i ? [[D(d), s.steps[i - 1][1]], [D(d), v]] : [[D(d), v]]));
    // a line whose later steps haven't been read stops a month after the last one
    pts.push([s.last ? new Date(+D(s.steps[s.steps.length - 1][0]) + 30 * 864e5) : stop, s.steps[s.steps.length - 1][1]]);
    svg.append("path").attr("class", "step").attr("d", d3.line(p => x(p[0]), p => y(p[1]))(pts));
    if (own.length) {
      svg.append("path").attr("class", "own").attr("d", d3.line(p => x(p[0]), p => y(p[1])).curve(d3.curveStepAfter)(own));
      const e = own[0], high = e[1] >= s.steps[0][1];
      svg.append("text").attr("class", "own-lbl").attr("x", x(e[0]) + 4).attr("y", y(e[1]) + (high ? -7 : 16)).text(`${Who} had ${show(e[1])}`);
      if (hit) svg.append("circle").attr("class", "own-dot").attr("cx", x(hit.on)).attr("cy", y(hit.c.total)).attr("r", 5);
    }
    s.steps.forEach(([d, v], i) => {
      const next = s.steps[i + 1];
      if (next && x(D(next[0])) - x(D(d)) < 16) return;       // no room for this step's number
      svg.append("text").attr("class", "step-lbl").attr("x", x(D(d)) + 3).attr("y", y(v) - 5).text(v);
    });
  }

  $("steps").innerHTML = `<table><thead><tr><th>Service</th><th>From</th><th>Score</th><th>Source</th></tr></thead><tbody>${
    [["Army, men", "army"], ["Navy, men", "navy"], ["Marine Corps, men", "usmc"], ["Marine Corps, women", "uswr"]].flatMap(([n, k]) =>
      SVC[k].steps.map(([d, v, src], i) => `<tr><td>${i ? "" : n}</td><td>${day(D(d))}</td><td class="num">${v}</td><td>${src}</td></tr>`)).join("")}</tbody></table>`;
  $("count-fig").addEventListener("input", draw);
  addEventListener("resize", draw);
  draw();
})();
