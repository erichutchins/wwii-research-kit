// The day's decisions (the build's `decisions`, from an engagement's decisions.yml): each choice the records show made,
// as a card with the record's words beside what the fleet's bulletins advised, one published at the time (`then`) and
// one with hindsight (`later`), each linked to its page. Where an engagement's module gives sketches for a decision
// (window.DecisionSketches[engagement][decision id], { a: [draw, caption], b: [draw, caption], h }), the pair is drawn
// above the words: what happened, and what the advice called for. The verdict is ours and is labelled so; the panel
// charts the comparison, it doesn't argue it.
window.DecisionsPanel = (() => {
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const VERDICT = { matched: "As advised", differed: "Not as advised", unclear: "Not recorded" };
  const AS = { then: "Advised at the time", later: "With hindsight" };
  // a citation's link and its words: the page where the ref names one (cominch-p009:3-5 -> p. 3-5), else the source's label
  // (a list of refs carries them all in its first's `ref`: its own page is the first of them)
  const page = c => { const r = String(c.ref || "").split(";")[0].trim(), m = /:(\d+(?:-\d+)?)$/.exec(r) || /objectPage=(\d+)$/.exec(r); return m ? `p. ${m[1].replace("-", "–")}` : c.label || "source"; };
  const links = c => [c, ...(c.more || [])].map(x => x.href ? `<a href="${esc(x.href)}" target="_blank" rel="noopener">${esc(page(x))}</a>` : esc(page(x))).join(", ");
  function mount(host, D) {
    const sk = (window.DecisionSketches || {})[D.id] || {};
    const list = d3.select(host).append("ol").attr("class", "dk");
    D.decisions.forEach(d => {
      const li = list.append("li").attr("class", "dk-card").attr("id", `decision-${d.id}`);
      li.append("div").attr("class", "dk-at").html(`<time class="typed" data-date="${esc(d.at.slice(0, 10))}">${esc(d.at.slice(-4))}${D.clock ? " " + esc(D.clock) : ""}</time> <span>${esc(d.actor)}</span>`);
      li.append("h3").text(d.title);
      li.append("p").attr("class", "dk-verdict").html(`<span class="dk-v dk-${esc(d.verdict)}">${VERDICT[d.verdict] || esc(d.verdict)}</span> ${esc(d.verdict_words)}`);
      const s = sk[d.id];
      if (s) {
        const viz = li.append("div").attr("class", "dk-viz");
        [["a", "What happened"], ["b", "What the advice called for"]].forEach(([side, label]) => {
          if (!s[side]) return;
          const fig = viz.append("figure");
          const svg = fig.append("svg").attr("viewBox", `0 0 300 ${side === "a" && s.h ? s.h : 180}`).attr("role", "img").attr("aria-label", `${label}: ${s[side][1]}`);
          s[side][0](svg);
          fig.append("figcaption").html(`<i>${label}</i>${esc(s[side][1])}`);
        });
      }
      const cols = li.append("div").attr("class", "dk-cols");
      if (d.did) cols.append("div").html(`<b>The record</b><p>${esc(d.did.words)} <span class="dk-src">${esc(d.did.source)}: ${links(d.did.cite)}</span></p>`);
      d.advice.forEach(a => cols.append("div").attr("class", `dk-${a.as}`).html(`<b>${AS[a.as]} · ${esc(a.cite.source_title)}</b><p>${esc(a.words)} <span class="dk-src">${links(a.cite)}</span></p>`));
    });
    d3.select(host).append("p").attr("class", "schem-note").text("The verdict on each card is ours: the record set beside the bulletins' words. Advised at the time is COMINCH P-009 (30 April 1945), the fleet's experience of suicide attacks to January; with hindsight is COMINCH P-0011 (31 August 1945), the whole campaign. The sketches are schematic except where a scale is drawn.");
  }
  return { applies: D => Array.isArray(D.decisions) && D.decisions.length > 0, panel: { id: "decisions", heading: "The day's decisions, beside the bulletins",
    intro: "Each choice the records show made that day, with what the fleet's own summaries of the suicide attacks advised: one written before Okinawa, one after the war.", mount } };
})();
