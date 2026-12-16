# /// script
# requires-python = ">=3.9"
# dependencies = ["pyyaml"]
# ///
"""The catalogue: the records as plain pages a researcher (or a search engine) can read without running a map.

One page for every subject the records follow (a boat, a ship, an Army unit, a Seabee battalion, a convoy, a command)
and every engagement: what it was, the dates the records cover, what has been transcribed and how far along it is,
its files to download, the archive items it cites (each linked to the archive's own page), and how to cite it. Then
the indexes (by kind, by year, by kind of record, by archive), the collections (the other side's records in the
original and in translation, the traced fronts, the silhouettes, the book's insignia) and a sitemap.

Everything is written from the committed records: subjects.json, engagements/index.json, SOURCES.yml, citations.json,
inventory.yml through subjects.json, the files in each subject's folder, and book/insignia/insignia.yml. The pages are
plain HTML (no script but a filter on the index), each with schema.org Dataset markup, so they are read without a
browser. Nothing is written into records/.

The output is generated, never committed (`site/catalogue/` is git-ignored): the deploy builds it
(.github/workflows/pages.yml), and so does the smoke test before it loads the pages.

  uv run tools/build_catalogue.py                      -> site/catalogue/
  uv run tools/build_catalogue.py --out DIR --sitemap _site/sitemap.xml
"""
import argparse
import csv
import html
import json
import re
import shutil
import sys
from collections import Counter, defaultdict
from pathlib import Path

import records
from build_subjects import SOURCE_WORDS
from catalogue_maps import CSS as MAP_CSS
from catalogue_maps import Frame
from records import KIT, RECORDS, load_yaml

BASE = "https://erichutchins.github.io/wwii-research-kit/"   # the published site: site/, records/, reference/
SITE_URL = BASE + "site/"
CAT_URL = SITE_URL + "catalogue/"
REPO = "https://github.com/erichutchins/wwii-unit-records"
KIT_REPO = "https://github.com/erichutchins/wwii-research-kit"
REC_HREF = "../../records/"   # the records, from a catalogue page (site/catalogue/ -> records/)
DATASET_ID = CAT_URL + "#dataset"
LICENSE = "https://creativecommons.org/licenses/by/4.0/"

csv.field_size_limit(sys.maxsize)
e = html.escape

KINDS = [   # the index's sections, in order: subjects.json kind -> heading, one of them
    ("boat", "Submarines", "a submarine"),
    ("ship", "Surface ships", "a ship"),
    ("unit", "Army units", "an Army unit"),
    ("battalion", "Seabee battalions", "a Seabee battalion"),
    ("convoy", "Japanese convoys", "a convoy"),
    ("command", "Commands", "a command"),
]
THEATRES = {"pacific": "Pacific", "atlantic": "Atlantic", "mediterranean": "Mediterranean", "europe": "Europe",
            "home": "United States"}
OF = {"us": "American", "jp": "Japanese", "de": "German", "uk": "British", "it": "Italian", "fr": "French"}
LANG = {"jp": "ja", "de": "de", "it": "it", "fr": "fr"}
STATUS = {   # inventory.yml's vocabulary, in words
    "not-searched": "not looked for yet", "missing": "looked for, not found", "found": "found, not transcribed",
    "available": "found, not transcribed", "in-progress": "being transcribed", "partial": "partly transcribed",
    "transcribed": "transcribed", "mapped": "transcribed and mapped", "verified": "checked by a second reader",
}
COUNTS = {   # subjects.json `records` keys, in words; the modern datasets (seafloor, weather) are left out
    "positions": "positions", "attack_sheets": "torpedo attack data sheets", "attacks": "torpedoes and gun attacks",
    "claims": "claims paired with losses", "japanese": "entries from the Japanese record", "depths": "depth entries",
    "layers": "density layers", "frupac": "FRUPAC radio-intelligence map notes", "dives": "dive logs",
    "stations": "stations", "placed": "stations placed on the map", "actions": "actions", "ships": "ships sailed in",
    "routes": "route legs", "relations": "dated relations to other units", "reported": "convoy ships named",
    "route": "route legs", "stops": "ports of call", "sightings": "sightings", "hits": "hits", "secondary":
    "from secondary sources", "voyages": "voyages", "logged_voyages": "logged voyages", "parts": "parts",
    "projects": "construction projects", "changes": "changes", "disposition": "dispositions", "log": "log entries",
    "task_organization": "task organization entries",
}
FILES = {   # a file's name -> what it holds, in a line
    "positions.csv": "positions as typed, with any correction beside them",
    "depths.csv": "depths, dives, depth charges and bombs", "layers.csv": "density layers",
    "attacks.csv": "torpedoes fired and gun attacks", "attack_sheets.yml": "torpedo attack data sheets, as typed",
    "japanese.yml": "the Japanese record of the attacks, in the original and in translation",
    "claims.yml": "claims paired with the losses recorded", "frupac.yml": "FRUPAC radio-intelligence map notes",
    "awards.yml": "the decorations the patrol earned, as their citations give them",
    "ship.yml": "the ship: class, hull, patrols, commanding officers", "README.md": "notes on the transcription",
    "decklog.csv": "deck-log positions (copied by hand at the archive)", "dives.yml": "dives and their context",
    "track.geojson": "the track (generated)", "tracks.geojson": "every track (generated)",
    "dives.json": "the dives (generated)", "seafloor.csv": "seafloor depth under each position (modern dataset)",
    "weather.csv": "reanalysis weather at each position (modern dataset)", "convoy.md": "the convoy: route, ships, sources",
    "engagement.md": "the engagement: what happened, from each side", "events.yml": "every dated entry, from either side",
    "engagement.json": "the engagement page's data (generated)", "log.yml": "the ship's own log, in the original and in translation",
    "stations.csv": "stations, as typed, each with its page", "actions.csv": "actions", "ships.csv": "ships sailed in",
    "routes.csv": "route legs between stations", "relations.csv": "dated relations to other units",
    "places.csv": "the places named, with coordinates", "voyages.csv": "voyages", "voyage_positions.csv": "positions at sea",
    "parts.csv": "the battalion's parts", "units.csv": "the unit's name and note",
}
SKIP_FILES = {"units.yml", "leads.yml"}


# ── citations ──────────────────────────────────────────────────────────────

def source_resolver(sources):
    pats = [(sid, re.compile(s["match"])) for sid, s in sources.items() if isinstance(s, dict) and "match" in s]

    def resolve(c):
        for sid, pat in pats:
            m = pat.match(c)
            if m:
                return sid, m
        return None, None
    return resolve


def link_for(sources, sid, m):
    t = (sources.get(sid) or {}).get("link")
    if not t:
        return ""
    return re.sub(r"\{(\d+)\}", lambda g: (m.group(int(g[1])) or "").strip() if int(g[1]) <= (m.re.groups or 0) else "", t)


class Cites:
    """The citations a set of files makes, grouped by source and item: {sid: {item: {pages}}}"""

    def __init__(self, resolve):
        self.resolve = resolve
        self.by = defaultdict(lambda: defaultdict(set))
        self.match = {}

    def add(self, c, page=None):
        c = (c or "").strip()
        if not c:
            return
        sid, m = self.resolve(c)
        if not sid:
            return
        if sid == "nara-catalog":
            item, pg = m.group(2), m.group(3)
        elif sid == "jacar":
            item, pg = m.group(1), (m.group(2) or "").strip().lstrip("p") or (page or "").lstrip("p")
        else:
            item, pg = c, None
        self.by[sid][item]
        if pg:
            self.by[sid][item].add(pg)
        self.match.setdefault((sid, item), m)

    def __bool__(self):
        return bool(self.by)


CITE_KEYS = {"source", "ref", "map", "page", "cite", "sources", "pages"}


def cites_in_yaml(data, cites, sources):
    def walk(x):
        if isinstance(x, dict):
            src = x.get("source")
            page = x.get("page") if isinstance(x.get("page"), str) else None
            for k, v in x.items():
                if k in CITE_KEYS:
                    for s in (v if isinstance(v, list) else [v]):
                        if isinstance(s, str):
                            for part in re.split(r"\s*;\s*", s):
                                if part in sources:   # a SOURCES.yml id (a `sources:` list)
                                    cites.by[part]
                                elif k == "source" and isinstance(src, str):
                                    cites.add(part, page)
                                else:
                                    cites.add(part)
                else:
                    walk(v)
        elif isinstance(x, list):
            for v in x:
                walk(v)
    walk(data)


def csv_cite_cols(header):
    return [c for c in ("page", "ref", "source", "map", "frames", "frame", "section_frame") if c in header]


def cites_in_rows(header, rows, cites):
    for col in csv_cite_cols(header):
        for r in rows:
            for c in re.split(r"[;\s]+(?=https?://)|\s*;\s*", r.get(col) or ""):
                cites.add(c)


def read_csv(path):
    with open(path, encoding="utf-8", newline="") as f:
        rd = csv.DictReader(f)
        return rd.fieldnames or [], list(rd)


def file_cites(path, cites, sources):
    try:
        if path.suffix == ".csv" and path.name not in ("seafloor.csv", "weather.csv"):
            header, rows = read_csv(path)
            cites_in_rows(header, rows, cites)
        elif path.suffix == ".yml":
            cites_in_yaml(load_yaml(path), cites, sources)
        elif path.suffix == ".md":
            t = path.read_text(encoding="utf-8")
            if t.startswith("---"):
                cites_in_yaml(records.load_yaml_text(t.split("---", 2)[1], str(path)), cites, sources)
            for m in re.finditer(r"\(((?:rg\d+-\d+/p\d+|jacar:C\d{11})[^)]*)\)", t):
                for c in re.split(r"[;,]\s*", m.group(1)):
                    cites.add(c.split(" ")[0] if c.startswith("rg") else c)
    except (OSError, ValueError, csv.Error):
        pass


# ── page parts ─────────────────────────────────────────────────────────────

CSS = """/* The catalogue's own few rules (tools/build_catalogue.py writes this file); the rest is home.css and chapter.css. */
.mast h1 { font: 400 clamp(34px, 4.6vw, 54px)/1.1 var(--serif); letter-spacing: 0; }   /* Special Elite is the front page's alone */
.mast { padding-top: 36px; }
.cat { max-width: 980px; padding-bottom: 48px; }
.cat .months { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 4px 22px; }
.cat .months .map { margin: 6px 0 0; }
.cat .months p { margin: 2px 0 10px; }
.cat h2 { font-weight: 400; font-style: italic; font-size: 30px; margin: 44px 0 8px; }
.cat h3 { font-weight: 400; font-size: 23px; margin: 26px 0 6px; }
.cat p, .cat li { max-width: 70ch; }
.cat .facts { display: grid; grid-template-columns: max-content 1fr; gap: 4px 20px; margin: 8px 0 0; font-size: 19.5px; }
.cat .facts dt { font-style: italic; color: var(--ink-3); }
.cat .facts dd { margin: 0; }
.cat table { width: 100%; border-collapse: collapse; font-size: 18px; margin-top: 8px; }
.cat th { text-align: left; font-weight: 400; font-style: italic; color: var(--ink-3); padding: 0 14px 5px 0;
          border-bottom: 1px solid var(--ink); vertical-align: bottom; }
.cat td { padding: 7px 14px 7px 0; border-bottom: 1px solid var(--rule); vertical-align: top; }
.cat td.n { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
.cat .muted, .cat .what { color: var(--ink-2); }
.cat .small { font-size: 16.5px; }
.cat .typed, .cat code { font-family: var(--typed); font-size: .86em; }
.cat [lang="ja"] { font-family: var(--ja); }
.cat .cite { border-left: 2px solid var(--rule); padding: 4px 0 4px 16px; font-size: 18px; color: var(--ink-2); }
.cat .browse { display: flex; flex-wrap: wrap; gap: 4px 22px; font-size: 19.5px; padding: 0; list-style: none; }
.cat .search { font: inherit; font-size: 19px; width: 100%; max-width: 32em; padding: 6px 10px; color: var(--ink);
               background: var(--surface); border: 1px solid var(--rule); border-radius: 3px; }
.cat .count { color: var(--ink-3); font-size: 16.5px; margin-left: 8px; }
@media (max-width: 640px) {
  .cat table, .cat tbody, .cat tr, .cat td { display: block; width: auto; }
  .cat thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .cat tr { padding: 10px 0; border-bottom: 1px solid var(--rule); }
  .cat td { padding: 0; border: 0; }
  .cat td.n { text-align: left; }
  .cat td[data-label]::before { content: attr(data-label) ": "; font-style: italic; color: var(--ink-3); }
  .cat .facts { grid-template-columns: 1fr; gap: 0; }
  .cat .facts dd { margin-bottom: 6px; }
}
"""


def page(name, title, description, crumb, body, ld=None, lede=""):
    """A catalogue page: the kit's navigation bar and breadcrumb, a masthead, the body; schema.org markup in the head"""
    trail = " / ".join([*(f'<a href="{e(h)}">{e(t)}</a>' for h, t in crumb), f'<span aria-current="page">{e(title)}</span>'])
    ld_json = json.dumps(ld, ensure_ascii=False).replace("</", "<\\/") if ld else ""
    ld_tag = f'<script type="application/ld+json">{ld_json}</script>\n' if ld else ""
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="data:,">
<title>{e(title)}: Charting WWII History</title>
<meta name="description" content="{e(description)}">
<link rel="canonical" href="{e(CAT_URL + name)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@500&display=swap">
<link rel="stylesheet" href="../chapter.css">
<link rel="stylesheet" href="../fonts/fonts.css">
<link rel="stylesheet" href="../home.css">
<link rel="stylesheet" href="catalogue.css">
<!-- Generated by tools/build_catalogue.py from the records: never edit by hand. -->
{ld_tag}</head>
<body>
<div class="page">
  <nav class="nav" aria-label="The kit" data-nav></nav>
  <script src="../nav.js"></script>
  <nav class="crumb" id="crumb" aria-label="Where this is in the kit"><div class="trail">{trail}</div></nav>
  <header class="mast">
    <h1>{e(title)}</h1>
    {f'<p class="lede">{lede}</p>' if lede else ""}
  </header>
  <main class="cat">
{body}
  </main>
</div>
<script src="../footer.js"></script>
</body>
</html>
"""


def lines_of(f):
    """A feature's lines as lists of (lon, lat): a LineString, a MultiLineString, a polygon's rings"""
    g = f.get("geometry") or {}
    c, t = g.get("coordinates") or [], g.get("type")
    if t == "LineString":
        return [c]
    if t in ("MultiLineString", "Polygon"):
        return c
    if t == "MultiPolygon":
        return [r for p in c for r in p]
    return []


def grow(box, lines):
    for ln in lines:
        for pt in ln:
            x, y = pt[0], pt[1]
            box = [x, y, x, y] if box is None else [min(box[0], x), min(box[1], y), max(box[2], x), max(box[3], y)]
    return box


def shape_svg(d, detail, label):
    """A silhouette's outline (and its detail lines), framed to its own extent: the path data uses M, L and Z alone"""
    nums = [float(x) for x in re.findall(r"-?\d*\.?\d+(?:e-?\d+)?", d + " " + (detail or ""))]
    xs, ys = nums[0::2], nums[1::2]
    if not xs or not ys:
        return ""
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    m = max(x1 - x0, y1 - y0) * 0.02
    det = f'<path class="detail" d="{e(detail)}"/>' if detail else ""
    return (f'<svg viewBox="{x0 - m:.2f} {y0 - m:.2f} {x1 - x0 + 2 * m:.2f} {y1 - y0 + 2 * m:.2f}" role="img" aria-label="{e(label)}">'
            f'<path class="hull" d="{e(d)}"/>{det}</svg>')


def cap(s):
    return s[:1].upper() + s[1:] if s else s


def fmt_date(d):
    m = re.match(r"(\d{4})-(\d{2})(?:-(\d{2}))?", d or "")
    if not m:
        return d or ""
    months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()
    y, mo, dd = m.group(1), months[int(m.group(2)) - 1], m.group(3)
    return f"{int(dd)} {mo} {y}" if dd else f"{mo} {y}"


def span_words(a, b):
    a, b = fmt_date(a), fmt_date(b)
    return a if not b or a == b else f"{a} – {b}"


def counts_words(rec, kind=""):
    words = {**COUNTS, "ships": "ships in the convoy"} if kind == "convoy" else COUNTS
    parts = [f"{n:,} {words.get(k, k.replace('_', ' '))}" for k, n in rec.items() if n and k not in ("seafloor", "weather")]
    return "; ".join(parts)


def rows_in(path):
    try:
        if path.suffix == ".csv":
            with open(path, encoding="utf-8", newline="") as f:
                return max(sum(1 for _ in csv.reader(f)) - 1, 0)
        if path.suffix == ".yml":
            d = load_yaml(path)
            return len(d) if isinstance(d, (list, dict)) else None
    except (OSError, ValueError, csv.Error):
        return None
    return None


def files_table(entries):
    """entries: (href to download, records path shown, github path or None, what, rows)"""
    if not entries:
        return ""
    trs = []
    for href, shown, gh, what, n in entries:
        gh_link = f' · <a href="{e(REPO)}/blob/main/{e(gh)}">on GitHub</a>' if gh else ""
        trs.append(f'<tr><td><a href="{e(href)}" download><code>{e(shown)}</code></a>{gh_link}</td>'
                   f'<td class="what" data-label="Holds">{e(what)}</td>'
                   f'<td class="n" data-label="Rows">{"" if n is None else f"{n:,}"}</td></tr>')
    return ('<table><thead><tr><th>File (download)</th><th>Holds</th><th class="n">Rows</th></tr></thead><tbody>\n'
            + "\n".join(trs) + "\n</tbody></table>")


def pages_words(pages):
    ns = sorted({int(p) for p in pages if str(p).isdigit()})
    if not ns:
        return ""
    runs, start, prev = [], ns[0], ns[0]
    for n in ns[1:] + [None]:
        if n is not None and n == prev + 1:
            prev = n
            continue
        runs.append(f"{start}" if start == prev else f"{start}–{prev}")
        if n is not None:
            start = prev = n
    return ("p. " if len(ns) == 1 else "pp. ") + ", ".join(runs)


def sources_html(cites, sources, nara_titles, limit=40):
    if not cites:
        return '<p class="muted">No citation found in these files.</p>'
    out = []
    order = sorted(cites.by, key=lambda s: (-(len(cites.by[s])), s))
    for sid in order:
        s = sources.get(sid) or {}
        items = cites.by[sid]
        title = s.get("title") or sid
        held = s.get("held") or ""
        rights = s.get("rights") or ""
        url = s.get("url")
        head = f'<a href="{e(url)}">{e(title)}</a>' if url else e(title)
        lis = []
        for item in sorted(items)[:limit]:
            m = cites.match.get((sid, item))
            pages = items[item]
            if sid == "nara-catalog":
                t = nara_titles.get(item, {})
                label = f'{e(t.get("title") or "National Archives item")} <span class="muted">(NAID {e(item)}' + \
                        (f', {e(t["series"])}' if t.get("series") else "") + ")</span>"
                href = f"https://catalog.archives.gov/id/{item}"
            elif sid == "jacar":
                label = f'<code>jacar:{e(item)}</code>'
                href = f"https://www.jacar.archives.go.jp/das/image/{item}"
            else:
                label = f"<code>{e(item)}</code>"
                href = link_for(sources, sid, m) if m else ""
            pw = pages_words(pages)
            a = f'<a href="{e(href)}">{label}</a>' if href else label
            pws = f' <span class="muted">{e(pw)}</span>' if pw else ""
            lis.append(f"<li>{a}{pws}</li>")
        more = f'<li class="muted">and {len(items) - limit} more</li>' if len(items) > limit else ""
        sub = f'<span class="muted small">{e(held)}{" · " + e(rights) if rights else ""}</span>' if held or rights else ""
        out.append(f'<h3>{head}</h3>{sub}\n<ul class="small">{"".join(lis)}{more}</ul>')
    return "\n".join(out)


def release():
    """The last release's version and DOI, from records/CITATION.cff (Zenodo's archive of the tagged release)"""
    p = RECORDS / "CITATION.cff"
    c = load_yaml(p) if p.exists() else {}
    return (str(c.get("version") or ""), str(c.get("doi") or "")) if isinstance(c, dict) else ("", "")


def cite_block(name, path):
    version, doi = release()
    where = (f'version {e(version)}, Zenodo, <a href="https://doi.org/{e(doi)}">https://doi.org/{e(doi)}</a>'
             f'{(", " + e(path)) if path else ""}' if doi else
             f'<a href="{e(REPO)}">{e(REPO)}</a>{(", " + e(path)) if path else ""}, the commit or date read')
    later = (f' For records newer than that release, give <a href="{e(REPO)}">the repository</a> and the commit or date read.'
             if doi else "")
    lead = f"{e(name)}, in " if name else ""
    return (f'<p class="cite">{lead}Eric Hutchins, with Claude (Anthropic), <i>WWII unit records</i> (dataset), {where}. '
            f'CC BY 4.0.{later} For a value you use, cite its original record as well: each row\'s citation is listed with it.</p>')


def dataset_ld(name, description, url, first=None, last=None, box=None, downloads=(), keywords=()):
    d = {"@context": "https://schema.org", "@type": "Dataset", "name": name, "description": description[:4900],
         "url": url, "license": LICENSE, "isAccessibleForFree": True,
         "creator": [{"@type": "Person", "name": "Eric Hutchins"}],
         "isPartOf": {"@type": "Dataset", "@id": DATASET_ID, "name": "WWII unit records", "url": CAT_URL},
         "keywords": ["World War II", *keywords]}
    if first or last:
        d["temporalCoverage"] = f"{(first or '..')[:10]}/{(last or '..')[:10]}"
    if box and len(box) == 4:
        w, s, ea, n = box
        d["spatialCoverage"] = {"@type": "Place", "geo": {"@type": "GeoShape", "box": f"{s} {w} {n} {ea}"}}
    if downloads:
        d["distribution"] = [{"@type": "DataDownload", "contentUrl": u, "encodingFormat": f} for u, f in downloads[:50]]
    return d


MIME = {".csv": "text/csv", ".yml": "application/yaml", ".md": "text/markdown", ".geojson": "application/geo+json",
        ".json": "application/json"}


# ── the build ──────────────────────────────────────────────────────────────

class Build:
    def __init__(self, out):
        self.out = out
        self.sources = load_yaml(RECORDS / "SOURCES.yml")
        self.resolve = source_resolver(self.sources)
        cj = RECORDS / "citations.json"
        self.nara = {str(k): v for k, v in (json.loads(cj.read_text(encoding="utf-8")) if cj.exists() else {}).items()}
        self.subjects = json.loads((RECORDS / "subjects.json").read_text(encoding="utf-8"))
        self.engagements = json.loads((RECORDS / "engagements" / "index.json").read_text(encoding="utf-8"))
        self.listed = [s for s in self.subjects if s.get("records") or any(
            isinstance(p, dict) and p.get("status") in ("mapped", "transcribed", "partial") for p in s.get("periods", []))]
        self.ids = {s["id"] for s in self.listed}
        load = lambda p: json.loads((RECORDS / p).read_text(encoding="utf-8")) if (RECORDS / p).exists() else {}
        self.army, self.seabees = load("army/army.json"), load("seabees/seabees.json")
        self.written = []          # page names, for the sitemap
        self.subject_cites = {}    # id -> Cites
        self.subject_files = {}    # id -> [kinds of file]
        self.problems = []

    def write(self, name, text):
        p = self.out / name
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(text, encoding="utf-8")
        if name.endswith(".html"):
            self.written.append(name)

    def href(self, sid):
        return f"{sid}.html" if sid in self.ids else None

    # files of a subject: its folder's, or its rows of the shared tables (an Army unit, a battalion)
    def folder_of(self, s):
        k = s["kind"]
        base = {"boat": "boats", "ship": "ships", "convoy": "convoys", "command": "commands"}.get(k)
        if not base:
            return None
        p = RECORDS / base / s["id"]
        return p if p.is_dir() else None

    def subject_files_of(self, s, cites):
        entries, downloads = [], []
        folder = self.folder_of(s)
        if folder:
            for p in sorted(folder.rglob("*")):
                if not p.is_file() or p.name in SKIP_FILES or p.name.startswith("."):
                    continue
                rel = p.relative_to(RECORDS).as_posix()
                file_cites(p, cites, self.sources)
                what = FILES.get(p.name, "")
                if p.parent != folder:
                    what = f"{p.parent.relative_to(folder).as_posix().replace('patrol-', 'patrol ')}: {what}".rstrip(": ")
                entries.append((REC_HREF + rel, rel, rel, what, rows_in(p)))
                downloads.append((BASE + "records/" + rel, MIME.get(p.suffix, "text/plain")))
            return entries, downloads
        table_dir = {"unit": "army", "battalion": "seabees"}.get(s["kind"])
        if not table_dir:
            return entries, downloads
        places_used = set()
        for p in sorted((RECORDS / table_dir).glob("*.csv")):
            if p.name in ("places.csv", "seafloor.csv", "weather.csv"):
                continue
            header, rows = read_csv(p)
            if "unit" not in header:
                continue
            mine = [r for r in rows if r.get("unit") == s["id"]]
            if not mine:
                continue
            places_used |= {r.get("place") for r in mine if r.get("place")}
            cites_in_rows(header, mine, cites)
            name = f"data/{s['id']}/{p.name}"
            self.write_csv(name, header, mine)
            entries.append((name, f"{table_dir}/{p.name}, its rows", f"{table_dir}/{p.name}",
                            FILES.get(p.name, ""), len(mine)))
            downloads.append((CAT_URL + name, "text/csv"))
        if places_used:
            header, rows = read_csv(RECORDS / table_dir / "places.csv")
            mine = [r for r in rows if r.get("place") in places_used]
            cites_in_rows(header, mine, cites)
            name = f"data/{s['id']}/places.csv"
            self.write_csv(name, header, mine)
            entries.append((name, f"{table_dir}/places.csv, the places these rows name", f"{table_dir}/places.csv",
                            FILES["places.csv"], len(mine)))
            downloads.append((CAT_URL + name, "text/csv"))
        return entries, downloads

    def write_csv(self, name, header, rows):
        p = self.out / name
        p.parent.mkdir(parents=True, exist_ok=True)
        with open(p, "w", encoding="utf-8", newline="") as f:
            w = csv.DictWriter(f, fieldnames=header, lineterminator="\n")
            w.writeheader()
            w.writerows(rows)

    def periods_html(self, s):
        k, ps = s["kind"], [p for p in s.get("periods", []) if isinstance(p, dict)]
        if not ps:
            return ""
        if k == "boat":
            trs = []
            for p in ps:
                nara = ", ".join(f'<a href="https://catalog.archives.gov/id/{n}">{n}</a>' for n in p.get("nara", []))
                trs.append(f'<tr><td>{e(p.get("name") or "Patrol " + str(p.get("n")))}</td>'
                           f'<td data-label="Dates">{e(p.get("dates") or span_words(p.get("from"), p.get("to")))}</td>'
                           f'<td data-label="Area">{e(p.get("area") or "")}</td>'
                           f'<td data-label="Status">{e(STATUS.get(p.get("status"), p.get("status") or ""))}</td>'
                           f'<td data-label="Transcribed" class="small">{e(", ".join(p.get("files", [])))}</td>'
                           f'<td data-label="Report (NAID)" class="small">{nara}</td></tr>')
            return ("<h2>The war patrols</h2>\n<table><thead><tr><th>Patrol</th><th>Dates</th><th>Area</th><th>Status</th>"
                    "<th>Transcribed</th><th>Report (NAID)</th></tr></thead><tbody>\n" + "\n".join(trs) + "</tbody></table>")
        if k in ("ship", "command"):
            months = [m for p in ps for m in (p.get("months") or ([p] if p.get("month") else []))]
            if not months:
                return ""
            trs = []
            for m in months:
                nara = ", ".join(f'<a href="https://catalog.archives.gov/id/{n}">{n}</a>' for n in m.get("nara", []))
                trs.append(f'<tr><td>{e(fmt_date(m.get("month")))}</td>'
                           f'<td data-label="Status">{e(STATUS.get(m.get("status"), m.get("status") or ""))}</td>'
                           f'<td data-label="Transcribed" class="small">{e(", ".join(m.get("files", [])))}</td>'
                           f'<td data-label="War diary (NAID)" class="small">{nara}</td>'
                           f'<td data-label="Note" class="small muted">{e(m.get("note") or "")}</td></tr>')
            return ("<h2>The war diary, month by month</h2>\n<table><thead><tr><th>Month</th><th>Status</th><th>Transcribed</th>"
                    "<th>War diary (NAID)</th><th>Note</th></tr></thead><tbody>\n" + "\n".join(trs) + "</tbody></table>")
        if k in ("unit", "battalion"):
            trs = []
            for m in ps:
                if not m.get("month"):
                    continue
                places = list(dict.fromkeys(m.get("places") or []))
                trs.append(f'<tr><td>{e(fmt_date(m["month"]))}</td>'
                           f'<td class="n" data-label="Stations">{m.get("stations", "")}</td>'
                           f'<td data-label="Places">{e(", ".join(places))}</td>'
                           f'<td data-label="From" class="small">{e("; ".join(SOURCE_WORDS.get(x, x) for x in (m.get("sources") or [m.get("source") or ""])))}'
                           f'{" (assumed)" if m.get("assumed") else ""}</td></tr>')
            if not trs:
                return ""
            return ("<h2>Month by month</h2>\n<p class=\"small muted\">The stations each month, the places they name, and the "
                    "record they come from (where that is a larger unit's, the unit's own place is assumed).</p>\n"
                    "<table><thead><tr><th>Month</th><th class=\"n\">Stations</th><th>Places</th><th>From</th></tr></thead><tbody>\n"
                    + "\n".join(trs) + "</tbody></table>")
        if k == "convoy":
            p = ps[0]
            stops = p.get("stops") or []
            lis = "".join(f'<li><span class="typed">{e(str(x.get("at", "")))}</span> {e(str(x.get("place") or x.get("port") or ""))}</li>'
                          for x in stops)
            return (f'<h2>The voyage</h2>\n<p>{e(s.get("route_words") or "")} · {e(span_words(p.get("from"), p.get("to")))}</p>'
                    + (f'<ul class="small">{lis}</ul>' if lis else ""))
        return ""

    def relations_html(self, s):
        rel = s.get("relations") or []
        if not rel:
            return ""
        lis = []
        for r in rel[:60]:
            other = r.get("other") or ""
            h = self.href(other)
            name = r.get("other_name") or other
            who = f'<a href="{e(h)}">{e(name)}</a>' if h else e(name)
            when = span_words(str(r.get("from") or "").lstrip("."), str(r.get("to") or "").lstrip("."))
            lis.append(f'<li>{e(str(r.get("relation", "")).replace("_", " "))} {"of" if r.get("dir") == "of" else "with"} '
                       f'{who} <span class="muted small">{e(when)} · {e(r.get("basis") or "")}</span></li>')
        more = f'<li class="muted">and {len(rel) - 60} more</li>' if len(rel) > 60 else ""
        return f"<h2>Relations</h2>\n<ul class=\"small\">{''.join(lis)}{more}</ul>"

    def subject(self, s):
        cites = Cites(self.resolve)
        entries, downloads = self.subject_files_of(s, cites)
        self.subject_cites[s["id"]] = cites
        rec = s.get("records") or {}
        self.subject_files[s["id"]] = [k for k, n in rec.items() if n and k not in ("seafloor", "weather")]
        name = s["name"]
        plain = s.get("plain") or ""
        kind_word = s.get("vessel") or dict((k, w) for k, _, w in KINDS).get(s["kind"], s["kind"])
        facts = [("What", cap(kind_word) + (f", {s['class']} class" if s.get("class") else "")
                  + (f" ({s['hull']})" if s.get("hull") else "")),
                 ("Side", OF.get(s.get("of"), s.get("of") or "")),
                 ("Theatre", THEATRES.get(s.get("theatre"), "")),
                 ("In the records", span_words(s.get("first"), s.get("last"))),
                 ("Status", STATUS.get(s.get("status"), s.get("status") or "")),
                 ("Transcribed", counts_words(rec, s["kind"]))]
        if s.get("name_ja"):
            facts.insert(1, ("In Japanese", f'<span lang="ja">{e(s["name_ja"])}</span>'))
        dl = "".join(f"<dt>{e(a)}</dt><dd>{b if a == 'In Japanese' else e(b)}</dd>" for a, b in facts if b)
        engs = s.get("engagements") or []
        eng_html = ""
        if engs:
            eng_html = "<h2>Engagements</h2>\n<ul>" + "".join(
                f'<li><a href="engagement-{e(x["id"])}.html">{e(x["title"])}</a> · '
                f'<a class="small" href="../engagement.html?e={e(x["id"])}">on the map</a></li>' for x in engs) + "</ul>"
        note = f'<h2>Note</h2>\n<p class="small">{e(s["note"])}</p>' if s.get("note") else ""
        folder = self.folder_of(s)
        path = folder.relative_to(RECORDS).as_posix() + "/" if folder else ""
        body = f"""<dl class="facts">{dl}</dl>
<p><a href="../subject.html?s={e(s['id'])}">See {e(s.get('short') or name)} on the map and timeline</a> ·
<a href="{e(REPO)}{('/tree/main/' + e(path)) if path else ''}">the records on GitHub</a></p>
{self.subject_map(s)}
{self.periods_html(s)}
{eng_html}
<h2>Files</h2>
{files_table(entries) or '<p class="muted">No files of its own.</p>'}
{self.relations_html(s)}
<h2>Sources cited</h2>
<p class="small muted">Every archive item these files cite, each linked to the archive's own copy; the pages are the
items' scan pages as the rows cite them.</p>
{sources_html(cites, self.sources, self.nara)}
{note}
<h2>How to cite</h2>
{cite_block(name, path)}"""
        desc = f"{name}: {plain}. Transcribed from its wartime records, every row citing its page" + \
               (f" ({counts_words(rec)})" if rec else "") + "."
        ld = dataset_ld(f"{name}: WWII records transcribed", desc, CAT_URL + s["id"] + ".html", s.get("first"),
                        s.get("last"), s.get("box"), downloads,
                        [x for x in (kind_word, s.get("class"), s.get("hull"), THEATRES.get(s.get("theatre"))) if x])
        kind_title = dict((k, t) for k, t, _ in KINDS).get(s["kind"], "")
        self.write(f"{s['id']}.html", page(f"{s['id']}.html", name, desc[:300],
                                           [("index.html", "The records"), (f"index.html#{s['kind']}", kind_title)],
                                           body, ld, e(cap(plain)) + "."))

    def engagement(self, g):
        folder = RECORDS / "engagements" / g["id"]
        cites = Cites(self.resolve)
        entries, downloads = [], []
        for p in sorted(folder.glob("*")):
            if p.is_file():
                rel = p.relative_to(RECORDS).as_posix()
                file_cites(p, cites, self.sources)
                entries.append((REC_HREF + rel, rel, rel, FILES.get(p.name, ""), rows_in(p)))
                downloads.append((BASE + "records/" + rel, MIME.get(p.suffix, "text/plain")))
        self.subject_cites["engagement-" + g["id"]] = cites
        subs = "".join("<li>" + (f'<a href="{e(self.href(x["id"]))}">{e(x["name"])}</a>' if self.href(x["id"]) else e(x["name"]))
                       + "</li>" for x in g.get("subjects", []))
        ej = folder / "engagement.json"
        fdays = [str(x.get("date")) for x in (json.loads(ej.read_text(encoding="utf-8")).get("fronts") or [])] if ej.exists() else []
        fronts_html = ("<h2>The front on these days</h2>\n<p>The situation maps traced for it: " + ", ".join(
            f'<a href="front-{e(d)}.html">{e(fmt_date(d))}</a>' for d in fdays if d) + ".</p>") if fdays else ""
        other = g.get("other_side")
        other_words = ("the other side's own record is entered" if other else
                       "the other side's record is still to find") if other is not None else ""
        facts = [("When", span_words(g.get("from"), g.get("to"))), ("Theatre", THEATRES.get(g.get("theater"), "")),
                 ("Followed", ", ".join(g.get("participants") or [])), ("Other side", other_words),
                 ("Languages", ", ".join(g.get("languages") or []) if isinstance(g.get("languages"), list) else "")]
        dl = "".join(f"<dt>{e(a)}</dt><dd>{e(b)}</dd>" for a, b in facts if b)
        path = f"engagements/{g['id']}/"
        body = f"""<dl class="facts">{dl}</dl>
<p><a href="../engagement.html?e={e(g['id'])}">See it on the map and clock</a> ·
<a href="{e(REPO)}/tree/main/{e(path)}">the records on GitHub</a></p>
{f'<h2>Subjects</h2><ul>{subs}</ul>' if subs else ''}
{fronts_html}
<h2>Files</h2>
{files_table(entries)}
<h2>Sources cited</h2>
{sources_html(cites, self.sources, self.nara)}
<h2>How to cite</h2>
{cite_block(g['title'], path)}"""
        desc = f"{g['title']}: {g.get('lede') or ''}"
        ld = dataset_ld(f"{g['title']}: WWII records from both sides", desc, CAT_URL + f"engagement-{g['id']}.html",
                        g.get("from"), g.get("to"), g.get("box"), downloads, ["engagement", THEATRES.get(g.get("theater"), "")])
        self.write(f"engagement-{g['id']}.html", page(f"engagement-{g['id']}.html", g["title"], desc[:300],
                                                       [("index.html", "The records"), ("index.html#engagements", "Engagements")],
                                                       body, ld, e(g.get("lede") or "")))

    # ── collections ──

    def other_side(self):
        """Every entry the records keep in its original language with a translation beside it"""
        groups = []
        for p in sorted(RECORDS.rglob("*.yml")):
            if p.name in ("SOURCES.yml",) or "fronts" in p.parts:
                continue
            t = p.read_text(encoding="utf-8")
            if "original:" not in t or "translation:" not in t:
                continue
            data = load_yaml(p)
            rows = []

            def walk(x):
                if isinstance(x, dict):
                    if x.get("original") and x.get("translation"):
                        rows.append(x)
                    for v in x.values():
                        walk(v)
                elif isinstance(x, list):
                    for v in x:
                        walk(v)
            walk(data)
            if rows:
                groups.append((p, rows))
        total = sum(len(r) for _, r in groups)
        langs = Counter()
        out = []
        for p, rows in groups:
            rel = p.relative_to(RECORDS)
            parts = rel.parts
            sid = parts[1] if parts[0] in ("boats", "ships") else None
            s = next((x for x in self.listed if x["id"] == sid), None)
            if parts[0] == "engagements":
                g = next((x for x in self.engagements if x["id"] == parts[1]), None)
                title = g["title"] if g else parts[1]
                link = f"engagement-{parts[1]}.html"
            else:
                title = (s["name"] if s else sid or "") + (f", {parts[2].replace('patrol-', 'war patrol ')}" if len(parts) > 3 else "")
                link = f"{sid}.html" if s else None
            trs = []
            for r in rows:
                orig = str(r["original"]).strip()
                lang = "ja" if re.search(r"[぀-ヿ一-鿿]", orig) else LANG.get(r.get("of"), "")
                langs[lang or "other"] += 1
                when = " ".join(str(r.get(k) or "") for k in ("date", "time", "zone")).strip() or str(r.get("at") or "")
                who = r.get("ship") or r.get("actor") or r.get("unit") or r.get("by") or ""
                src = r.get("source") or r.get("ref") or ""
                page_ = r.get("page") or ""
                cite = f"{src} {page_}".strip() if isinstance(src, str) else ""
                sid_, m = self.resolve(src) if isinstance(src, str) else (None, None)
                href = ""
                if sid_ == "jacar" and m:
                    href = f"https://www.jacar.archives.go.jp/das/image/{m.group(1)}"
                elif sid_ and m:
                    href = link_for(self.sources, sid_, m)
                cite_html = f'<a href="{e(href)}"><code>{e(cite)}</code></a>' if href else f"<code>{e(cite)}</code>"
                lang_attr = f' lang="{lang}"' if lang else ""
                trs.append(f'<tr><td class="small"><span class="typed">{e(when)}</span><br>{e(str(who))}</td>'
                           f'<td data-label="Original"{lang_attr}>{e(orig)}</td>'
                           f'<td data-label="Translation">{e(str(r["translation"]).strip())}</td>'
                           f'<td data-label="Source" class="small">{cite_html}</td></tr>')
            head = f'<a href="{e(link)}">{e(title)}</a>' if link else e(title)
            out.append(f'<h3>{head} <span class="count">{len(rows)} entries · <a href="{REC_HREF}{e(rel.as_posix())}" download><code>{e(rel.as_posix())}</code></a></span></h3>\n'
                       '<table><thead><tr><th>When, who</th><th>Original</th><th>Translation</th><th>Source</th></tr></thead><tbody>\n'
                       + "\n".join(trs) + "</tbody></table>")
        tables = []
        for name, what in (("escort-routes.csv", "the 1st Surface Escort Division's routes"),
                           ("escort-months.csv", "each month's convoy statistics by route"),
                           ("sailings.csv", "every convoy on the division's route charts, April 1942 – March 1945"),
                           ("marks.csv", "every attack, loss and submarine claim marked on the charts"),
                           ("attacked-ships.csv", "ships attacked, December 1941 – February 1945, from the Navy General Staff's daily summary")):
            p = RECORDS / "convoys" / name
            if p.exists():
                tables.append((REC_HREF + f"convoys/{name}", f"convoys/{name}", f"convoys/{name}", what, rows_in(p)))
        body = f"""<p>{total:,} entries from {len(groups)} files, each as written ({langs.get('ja', 0):,} of them in Japanese),
with the English beside it and the page it was read on. The translations are Claude's; no translator has checked them,
and the original is here so that one can.</p>
<h2>The Imperial Navy's escort tables</h2>
<p class="small">Tables kept as written (values in the original, as the diaries write them), from the 1st Surface Escort
Division's war diaries and the Navy General Staff's daily summaries on JACAR.</p>
{files_table(tables)}
<h2>Entries, by patrol, ship and engagement</h2>
{"".join(out)}"""
        desc = ("Imperial Japanese Navy war diaries, escort reports and ship's logs, and German, Italian and French records, "
                "transcribed in the original with English translations beside them, each citing its archive page.")
        ld = dataset_ld("WWII records of the other side, in the original and in translation", desc, CAT_URL + "other-side.html",
                        downloads=[(BASE + "records/" + t[1], "text/csv") for t in tables],
                        keywords=["Imperial Japanese Navy", "JACAR", "translation", "convoys"])
        self.write("other-side.html", page("other-side.html", "The other side's records, in the original and in translation",
                                           desc, [("index.html", "The records")], body, ld,
                                           "The Imperial Japanese Navy's war diaries, escort reports and logs, and the German, Italian and French records, as written, with a translation beside each."))
        return total

    def fronts(self):
        folder = RECORDS / "fronts"
        days = sorted(p for p in folder.glob("12ag-*.yml"))
        combined, trs, by_month, all_box = [], [], defaultdict(list), None
        info = []
        for y in days:
            d = load_yaml(y) or {}
            stem = y.stem
            gj = folder / f"{stem}.geojson"
            g = json.loads(gj.read_text(encoding="utf-8")) if gj.exists() else {"features": []}
            fronts = [f for f in g.get("features", []) if (f.get("properties") or {}).get("kind") == "front"]
            combined += fronts
            date = str(d.get("date") or stem[5:])
            by_month[date[:7]].append((date, fronts))
            for f in fronts:
                all_box = grow(all_box, lines_of(f))
            info.append((y, d, g, fronts))
        for i, (y, d, g, fronts) in enumerate(info):
            prev = info[i - 1][0].stem[5:] if i else None
            nxt = info[i + 1][0].stem[5:] if i + 1 < len(info) else None
            trs.append(self.front_day(y, d, g, fronts, prev, nxt))
        self.write("data/fronts-1944-1945.geojson", json.dumps(
            {"type": "FeatureCollection", "properties": {
                "title": "HQ Twelfth Army Group's front line, as its daily situation maps drew it, traced",
                "source": "Library of Congress, Geography and Map Division (SOURCES.yml loc-12ag); each feature's cite names its sheet",
                "licence": "CC BY 4.0, WWII unit records", "generated_by": "tools/build_catalogue.py"},
             "features": combined}, separators=(",", ":"), ensure_ascii=False))
        months = []
        for m in sorted(by_month):
            ds = by_month[m]
            fr = Frame(all_box or [-5, 43, 16, 55], 420, max_height=380)
            last = next((x for x in reversed(ds) if x[1]), None)
            layers = [f'<path class="front faint" d="{" ".join(fr.path(ln, step=1.5) for _, fs in ds for f in fs for ln in lines_of(f))}"/>']
            if last:
                layers.append(f'<path class="front" d="{" ".join(fr.path(ln) for f in last[1] for ln in lines_of(f))}"/>')
            first = ds[0][0]
            cap_ = (f'<a href="front-{first}.html">{e(fmt_date(m))}</a>' +
                    (f' <span class="muted">· heavy: <a href="front-{last[0]}.html">{e(fmt_date(last[0]))}</a></span>' if last else ' <span class="muted">· no front drawn</span>'))
            months.append(f'<div>{fr.svg(layers, f"The front in {fmt_date(m)}")}<p class="small">{cap_}</p></div>')
        body = f"""<p>The front line as HQ Twelfth Army Group's daily situation maps drew it, traced from the Library of
Congress's scans and fitted to the ground by the towns on each sheet: {len(days)} days, with the unit symbols read on
{sum(1 for y in days if (folder / f"{y.stem}-units.csv").exists())} of them. A staff's picture of each day at the map's hour,
traced to a kilometre or two; context, not any unit's position. How it was traced and checked:
<a href="{e(REPO)}/blob/main/fronts/README.md">fronts/README.md</a>.</p>
<p><a href="data/fronts-1944-1945.geojson" download>Every day's front in one GeoJSON file</a>
<span class="muted small">({len(combined):,} lines, each with its date, hour and sheet)</span> ·
<a href="{REC_HREF}fronts/sitmaps.csv" download>the Library's list of the sheets</a></p>
<h2>Month by month</h2>
<p class="small muted">Each month's fronts, every day faint and the month's last drawn front heavy. Each day has its own
map: open a month, or a day below.</p>
<div class="months">{"".join(months)}</div>
<h2>Day by day</h2>
<table><thead><tr><th>Day</th><th>As of</th><th>Sheet</th><th>Drawn</th></tr></thead><tbody>
{chr(10).join(trs)}
</tbody></table>"""
        desc = ("The Western Front, 6 June 1944 to 7 June 1945, traced day by day from HQ Twelfth Army Group's situation "
                "maps (Library of Congress) as GeoJSON, with the divisions' symbols read on some days.")
        ld = dataset_ld("Twelfth Army Group's daily front line, 1944–1945, traced", desc, CAT_URL + "fronts.html",
                        "1944-06-06", "1945-06-07", all_box or [-5.0, 42.0, 16.0, 55.0],
                        [(CAT_URL + "data/fronts-1944-1945.geojson", "application/geo+json")],
                        ["situation maps", "front line", "historical GIS", "GeoJSON", "European Theater of Operations"])
        self.write("fronts.html", page("fronts.html", "The front in Europe, day by day", desc,
                                       [("index.html", "The records")], body, ld,
                                       "Twelfth Army Group's daily situation maps, 1944–45, traced to GeoJSON: the front line every day, the divisions on some."))
        return len(days)

    def front_day(self, y, d, g, fronts, prev, nxt):
        """One day's traced sheet on its own page: the front, the unit symbols read, the towns it was fitted to"""
        folder = y.parent
        stem = y.stem
        date = str(d.get("date") or stem[5:])
        item = d.get("item") or ""
        loc = f"https://www.loc.gov/resource/g5701s.{item}/" if item else ""
        units = [f for f in g.get("features", []) if (f.get("properties") or {}).get("kind") == "unit"]
        towns = []
        gc = folder / f"{stem}-gcps.csv"
        if gc.exists():
            towns = [r for r in read_csv(gc)[1] if r.get("lat") and r.get("lon")]
        box = (g.get("properties") or {}).get("box")
        if not box:
            b = None
            for f in fronts:
                b = grow(b, lines_of(f))
            b = grow(b, [[tuple(f["geometry"]["coordinates"]) for f in units]] if units else [])
            box = b or [-5, 43, 16, 55]
        fr = Frame(box, 960)
        layers = []
        tpts = []
        for r in towns:
            try:
                x, y_ = fr.xy(float(r["lon"]), float(r["lat"]))
            except ValueError:
                continue
            tpts.append(f'<circle class="town" cx="{x:.1f}" cy="{y_:.1f}" r="1.8"><title>{e(r["town"])}</title></circle>')
        layers.append("".join(tpts))
        if fronts:
            layers.append(f'<path class="front" d="{" ".join(fr.path(ln, step=0.5) for f in fronts for ln in lines_of(f))}"/>')
        up = []
        for f in units:
            p = f["properties"]
            x, y_ = fr.xy(*f["geometry"]["coordinates"][:2])
            side = "axis" if p.get("of") in ("de", "it") else "allied"
            ech = str(p.get("echelon") or "")
            r = 2.6 + 0.8 * max(0, len(ech) - 2)
            label = str(p.get("label") or "")
            tip = f'{OF.get(p.get("of"), p.get("of") or "")} {ech.upper()} {p.get("arm") or ""} {label}'.strip()
            up.append(f'<circle class="unit {side}" cx="{x:.1f}" cy="{y_:.1f}" r="{r:.1f}"><title>{e(tip)}</title></circle>')
            if len(ech) >= 3 and label:
                up.append(f'<text class="unit-label" x="{x + r + 2:.1f}" y="{y_ + 3:.1f}">{e(label)}</text>')
        layers.append("".join(up))
        title = f"The front on {fmt_date(date)}"
        mapsvg = fr.svg(layers, f"HQ Twelfth Army Group's situation map, {fmt_date(date)}, traced")
        legend = ('<p class="legend">' + ('<span><i></i>the front line, as drawn</span>' if fronts else '<span>no front drawn on this sheet</span>')
                  + ("<span><b class=\"allied\"></b>an Allied unit's symbol</span><span><b class=\"axis\"></b>a German unit's symbol</span>" if units else "")
                  + (f'<span><b class="town"></b>the {len(tpts)} towns the sheet is fitted to</span>' if tpts else "") + "</p>")
        nav = ('<p class="days">' + (f'<a href="front-{prev}.html" rel="prev">← {e(fmt_date(prev))}</a>' if prev else "<span></span>")
               + (f'<a href="front-{nxt}.html" rel="next">{e(fmt_date(nxt))} →</a>' if nxt else "<span></span>") + "</p>")
        rows = ""
        if units:
            order = {"xxxxxx": 0, "xxxxx": 1, "xxxx": 2, "xxx": 3, "xx": 4, "x": 5}
            us = sorted(units, key=lambda f: (f["properties"].get("of") in ("de", "it"), order.get(f["properties"].get("echelon"), 9),
                                             str(f["properties"].get("label"))))
            rows = ("<h2>The unit symbols, as read</h2>\n<p class=\"small muted\">Each symbol as drawn on the sheet: its side, its "
                    "size (XX a division, XXX a corps, XXXX an army) and its label. A symbol stands in its unit's area as the staff "
                    "drew it, not at any unit's own position.</p>\n<table><thead><tr><th>Label</th><th>Side</th><th>Size</th><th>Arm</th></tr></thead><tbody>"
                    + "".join(f'<tr><td class="typed">{e(str(f["properties"].get("label") or ""))}</td>'
                              f'<td data-label="Side">{e(OF.get(f["properties"].get("of"), f["properties"].get("of") or ""))}</td>'
                              f'<td data-label="Size" class="typed">{e(str(f["properties"].get("echelon") or "").upper())}</td>'
                              f'<td data-label="Arm">{e(str(f["properties"].get("arm") or ""))}</td></tr>' for f in us)
                    + "</tbody></table>")
        fit = (g.get("properties") or {}).get("fit_km")
        files = [(REC_HREF + f"fronts/{stem}{suf}", f"fronts/{stem}{suf}", f"fronts/{stem}{suf}", what, rows_in(folder / f"{stem}{suf}"))
                 for suf, what in ((".geojson", "the front and the symbols, traced (generated)"), (".yml", "the sheet as read, and the trace's hand decisions"),
                                   ("-gcps.csv", "the towns the sheet is fitted to"), ("-units.csv", "the unit symbols, as read, on the scan"))
                 if (folder / f"{stem}{suf}").exists()]
        fit_html = f"<dt>Fit</dt><dd>{fit} km (the towns' error, leave-one-out)</dd>" if fit is not None else ""
        body = f"""{nav}
<dl class="facts"><dt>The sheet</dt><dd>{f'<a href="{e(loc)}">{e(str(d.get("title") or item))}</a>' if loc else e(str(d.get("title") or ""))}</dd>
<dt>As of</dt><dd class="typed">{e(str(d.get("as_of") or ""))}</dd>
{fit_html}</dl>
{mapsvg}
{legend}
<p class="small muted">Traced from the Library of Congress's scan of the sheet (open it above), fitted to the towns
marked: a staff's picture of the day at the map's hour, good to a kilometre or two. Land is today's coastline (Natural
Earth). How the front is traced and checked: <a href="{e(REPO)}/blob/main/fronts/README.md">fronts/README.md</a>.</p>
<h2>Files</h2>
{files_table(files)}
{rows}
<h2>How to cite</h2>
{cite_block(f"HQ Twelfth Army Group's situation map of {fmt_date(date)}, traced", f"fronts/{stem}.geojson")}
<p class="small muted">And the sheet itself: Library of Congress, Geography and Map Division, {e(item)}.</p>
{nav}"""
        desc = (f"The Western Front on {fmt_date(date)} as HQ Twelfth Army Group's situation map drew it, traced and fitted "
                f"to the ground: the front line" + (f" and {len(units)} unit symbols" if units else "") + ", as GeoJSON.")
        ld = dataset_ld(f"Twelfth Army Group's situation map, {fmt_date(date)}, traced", desc, CAT_URL + f"front-{date}.html",
                        date, date, box, [(BASE + f"records/fronts/{stem}.geojson", "application/geo+json")],
                        ["situation maps", "front line", "historical GIS"])
        self.write(f"front-{date}.html", page(f"front-{date}.html", title, desc, [("index.html", "The records"),
                                              ("fronts.html", "The front in Europe")], body, ld))
        nu = len(units)
        return (f'<tr><td><a href="front-{date}.html">{e(fmt_date(date))}</a></td>'
                f'<td data-label="As of" class="small typed">{e(str(d.get("as_of") or ""))}</td>'
                f'<td data-label="Sheet" class="small">{f"<a href={chr(34)}{e(loc)}{chr(34)}>{e(item)}</a>" if loc else ""}</td>'
                f'<td data-label="Drawn" class="small">{"front" if fronts else "no front"}{f", {nu} symbols" if nu else ""}</td></tr>')

    def roads(self):
        """OSS Map No. 967 (1942): its primary roads and landing places, traced and fitted to its towns"""
        folder = RECORDS / "roads"
        gj = folder / "oss967-primary.geojson"
        if not gj.exists():
            return 0
        g = json.loads(gj.read_text(encoding="utf-8"))
        roads = g.get("features", [])
        _, lands = read_csv(folder / "oss967-landings.csv") if (folder / "oss967-landings.csv").exists() else ([], [])
        _, towns = read_csv(folder / "oss967-gcps.csv") if (folder / "oss967-gcps.csv").exists() else ([], [])
        box = None
        for f in roads:
            box = grow(box, lines_of(f))
        fr = Frame(box or [-2.5, 32, 11.5, 37.5], 960)
        layers = [f'<path class="road" d="{" ".join(fr.path(ln, step=0.5) for f in roads for ln in lines_of(f))}"/>']
        for r in lands:
            try:
                x, y = fr.xy(float(r["lon"]), float(r["lat"]))
            except (ValueError, KeyError):
                continue
            layers.append(f'<circle class="landing {e(r.get("kind") or "")}" cx="{x:.1f}" cy="{y:.1f}" r="2.6"><title>{e(r.get("kind") or "")} landing place, {e(r.get("near") or "")}</title></circle>')
        for r in towns:
            try:
                x, y = fr.xy(float(r["lon"]), float(r["lat"]))
            except (ValueError, KeyError):
                continue
            layers.append(f'<circle class="town" cx="{x:.1f}" cy="{y:.1f}" r="2"/><text class="town-label" x="{x + 4:.1f}" y="{y - 3:.1f}">{e(r["town"])}</text>')
        fit = (roads[0].get("properties") or {}).get("fit_km") if roads else None
        n_ext = sum(1 for r in lands if r.get("kind") == "extensive")
        legend = ('<p class="legend"><span><i class="road"></i>a primary road, as the map draws it</span>'
                  f'<span><b class="allied"></b>a minor beach or landing place ({len(lands) - n_ext})</span>'
                  f'<span><b class="axis"></b>an extensive beach ({n_ext})</span><span><b class="town"></b>the {len(towns)} towns the map is fitted to</span></p>')
        files = [(REC_HREF + f"roads/{n}", f"roads/{n}", f"roads/{n}", what, rows_in(folder / n))
                 for n, what in (("oss967-primary.geojson", "the primary roads, traced (generated)"),
                                 ("oss967-landings.csv", "the landing places the map marks (generated)"),
                                 ("oss967-gcps.csv", "the towns the scan is fitted to"), ("README.md", "how it was traced, and its error"))
                 if (folder / n).exists()]
        body = f"""<p>OSS Map No. 967, <i>Algeria and Tunisia: Principal Highways and Landing Places</i> (22 August 1942), at
about 1:3,000,000: its primary roads and its marked beaches, traced from the scan and fitted to {len(towns)} towns
{f"({fit} km leave-one-out error)" if fit else ""}. A sketch of the network for context, not navigation: a road is good to
a few kilometres. The Army units' road moves in North Africa follow it where the reports give only the towns and the miles.</p>
{fr.svg(layers, "OSS Map No. 967, 1942: primary roads and landing places, traced")}
{legend}
<p class="small muted">Land is today's coastline (Natural Earth). How it was traced:
<a href="{e(REPO)}/blob/main/roads/README.md">roads/README.md</a>.</p>
<h2>Files</h2>
{files_table(files)}
<h2>How to cite</h2>
{cite_block("OSS Map No. 967 (1942), traced", "roads/")}"""
        desc = ("The primary roads and landing places of Algeria and Tunisia as the OSS mapped them in August 1942, traced "
                "from OSS Map No. 967 and fitted to the ground, as GeoJSON and CSV.")
        ld = dataset_ld("OSS Map No. 967 (1942), Algeria and Tunisia: roads and landing places, traced", desc,
                        CAT_URL + "roads-oss967.html", "1942-08-22", "1942-08-22", box,
                        [(BASE + "records/roads/oss967-primary.geojson", "application/geo+json"),
                         (BASE + "records/roads/oss967-landings.csv", "text/csv")],
                        ["historical maps", "roads", "North Africa", "Operation Torch", "historical GIS"])
        self.write("roads-oss967.html", page("roads-oss967.html", "Roads and landing places of Algeria and Tunisia, 1942",
                                             desc, [("index.html", "The records")], body, ld,
                                             "OSS Map No. 967, traced: the primary roads and the beaches it marks, fitted to its towns."))
        return len(roads)

    def silhouettes(self):
        y = json.loads((RECORDS / "silhouettes" / "silhouettes.json").read_text(encoding="utf-8"))
        out, n = [], 0
        for group, title in (("aircraft", "Aircraft"), ("ships", "Ships"), ("vehicles", "Vehicles")):
            items = y.get(group) or {}
            cards = []
            for k, v in sorted(items.items(), key=lambda kv: str(kv[1].get("name") or kv[0])):
                n += 1
                srcs = ", ".join((self.sources.get(x) or {}).get("short") or (self.sources.get(x) or {}).get("title") or x
                                 for x in v.get("sources", []))
                if group == "aircraft":
                    views = []
                    for view in ("profile", "plan", "front"):
                        vv = v.get(view)
                        if isinstance(vv, dict) and vv.get("d"):
                            views.append(f'<svg viewBox="-1 -1 {float(vv["w"]) + 2:g} {float(vv["h"]) + 2:g}" role="img" aria-label="{e(view)}">'
                                         f'<path class="hull" d="{e(vv["d"])}"/></svg>')
                    pic = f'<div class="views">{"".join(views)}</div>'
                else:
                    pic = shape_svg(v.get("d") or "", (v.get("detail") or {}).get("lines") if isinstance(v.get("detail"), dict) else "",
                                    str(v.get("name") or k))
                what = str(v.get("type") or v.get("dims") or (f'{v["length"]:g} ft long' if isinstance(v.get("length"), (int, float)) else ""))
                plate = str(v.get("plate") or v.get("source") or srcs)
                cards.append(f'<figure class="sil" id="{e(k)}">{pic}<figcaption>{e(v.get("name") or k)}'
                             f'{f" <span class={chr(34)}muted{chr(34)}>· {e(what)}</span>" if what else ""}'
                             f'<br><span class="muted" title="{e(plate)}">{e(plate[:140] + ("…" if len(plate) > 140 else ""))}</span></figcaption></figure>')
            if cards:
                out.append(f'<h2>{title} <span class="count">{len(cards)}</span></h2>\n<div class="sils">' + "".join(cards) + "</div>")
        body = f"""<p>{n} recognition silhouettes, each traced from a wartime recognition plate or drawn to its printed
dimensions, and each citing the plate under it. The shapes are data (SVG path data in YAML), not pictures, so they can
be drawn at any size; each is drawn here from the file. An aircraft shows its side, top and front views; a ship its
profile, to the scale of its own card. <a href="../silhouettes.html">See them drawn to scale against each other</a>.</p>
{files_table([(REC_HREF + "silhouettes/silhouettes.yml", "silhouettes/silhouettes.yml", "silhouettes/silhouettes.yml", "the shapes, by hand, each with its plate", None),
              (REC_HREF + "silhouettes/silhouettes.json", "silhouettes/silhouettes.json", "silhouettes/silhouettes.json", "the same, generated for the pages", None)])}
{"".join(out)}"""
        desc = ("Recognition silhouettes of WWII aircraft, ships and vehicles, traced from wartime recognition plates "
                "(ONI, CINCPAC-CINCPOA, Journal of Recognition, War Department manuals), as SVG path data, each citing its plate.")
        ld = dataset_ld("WWII recognition silhouettes, traced from the wartime plates", desc, CAT_URL + "silhouettes.html",
                        downloads=[(BASE + "records/silhouettes/silhouettes.yml", "application/yaml"),
                                   (BASE + "records/silhouettes/silhouettes.json", "application/json")],
                        keywords=["aircraft recognition", "ship recognition", "silhouettes", "SVG"])
        self.write("silhouettes.html", page("silhouettes.html", "Recognition silhouettes", desc,
                                            [("index.html", "The records")], body, ld,
                                            "Aircraft, ships and vehicles traced from the wartime recognition plates, each citing its plate."))
        return n

    def insignia(self):
        p = KIT / "book" / "insignia" / "insignia.yml"
        if not p.exists():
            return 0
        y = load_yaml(p) or {}
        cards = []
        for k, v in y.items():
            if not isinstance(v, dict):
                continue
            period = str(v.get("period") or "")
            src = str(v.get("source") or "")
            name = src.rsplit("File:", 1)[-1] if "File:" in src else ""
            img = (f'<img src="https://commons.wikimedia.org/wiki/Special:FilePath/{e(name)}?width=240" alt="{e(v.get("name") or k)}, '
                   f'shoulder sleeve insignia" loading="lazy" decoding="async">') if name else ""
            cards.append(f'<figure class="patch" id="{e(k)}">{f"<a href={chr(34)}{e(src)}{chr(34)}>{img}</a>" if img else ""}'
                         f'<figcaption>{e(v.get("name") or k)}<span class="muted">{e(v.get("licence") or "")}, Wikimedia Commons</span>'
                         f'<span class="muted">{e(period)}</span></figcaption></figure>')
        body = f"""<p>The shoulder sleeve insignia the kit's book draws in its chain-of-command figures: {len(cards)} formations,
each with the years its patch was worn as far as they have been checked; some are still to check, and say so. The
designs are the US Army's. The pictures are Wikimedia Commons' renderings, shown from Commons under the licence each
gives (click one for its page and credit), not copies held here. The list is the kit's
<a href="{e(KIT_REPO)}/blob/main/book/insignia/insignia.yml"><code>book/insignia/insignia.yml</code></a>.</p>
<div class="patches">{"".join(cards)}</div>"""
        self.write("insignia.html", page("insignia.html", "Shoulder sleeve insignia", "The US Army formations' shoulder "
                                         "patches the kit's book draws, with the years each was worn as far as checked.",
                                         [("index.html", "The records")], body, None,
                                         "The formations' patches the book draws, and how far the years each was worn have been checked."))
        return len(cards)

    def subject_map(self, s):
        """A subject's own map: a boat's or ship's track and attacks, a unit's or battalion's stations in date order"""
        k = s["kind"]
        lines, pts, attacks = [], [], []
        if k in ("boat", "ship") and s.get("geojson") and (RECORDS / s["geojson"]).exists():
            g = json.loads((RECORDS / s["geojson"]).read_text(encoding="utf-8"))
            for f in g.get("features", []):
                kind = (f.get("properties") or {}).get("kind")
                if kind == "track":
                    lines += lines_of(f)
                elif kind == "attack" and (f.get("geometry") or {}).get("type") == "Point":
                    attacks.append(f["geometry"]["coordinates"][:2])
        elif k == "unit":
            u = next((x for x in self.army.get("units", []) if x.get("unit") == s["id"]), None)
            pts = [(r["lon"], r["lat"], r.get("place") or "", r.get("date") or "", False)
                   for r in (u or {}).get("stations", []) if r.get("lat") is not None and r.get("lon") is not None]
        elif k == "battalion":
            pts = [(r["lon"], r["lat"], r.get("place") or "", r.get("date") or "", bool(r.get("assumed")))
                   for r in self.seabees.get("rows", []) if r.get("unit") == s["id"] and r.get("part") == "battalion"
                   and r.get("lat") is not None and r.get("lon") is not None]
        if not lines and not pts:
            return ""
        allx = [p[0] for ln in lines for p in ln] + [p[0] for p in pts] + [a[0] for a in attacks]
        if allx and max(allx) - min(allx) > 180:   # across the date line: count east of it from Greenwich, past 180
            fix = lambda x: x + 360 if x < 0 else x
            lines = [[(fix(p[0]), p[1]) for p in ln] for ln in lines]
            pts = [(fix(p[0]), *p[1:]) for p in pts]
            attacks = [(fix(a[0]), a[1]) for a in attacks]
        box = grow(None, lines + [[(p[0], p[1]) for p in pts]] + [attacks])
        w, s_, e_, n = box
        pad = max(e_ - w, n - s_, 1.0) * 0.08
        fr = Frame([w - pad, s_ - pad, e_ + pad, n + pad], 960, max_height=620)
        layers = []
        if lines:
            layers.append(f'<path class="track" d="{" ".join(fr.path(ln, step=0.6) for ln in lines)}"/>')
        if pts:
            layers.append(f'<path class="leg" d="{fr.path([(p[0], p[1]) for p in pts], step=0.3)}"/>')
            seen = set()
            for lon, lat, place, date, assumed in pts:
                x, y_ = fr.xy(lon, lat)
                key = (round(x), round(y_))
                if key in seen:
                    continue
                seen.add(key)
                layers.append(f'<circle class="stop{" assumed" if assumed else ""}" cx="{x:.1f}" cy="{y_:.1f}" r="3.2"><title>{e(str(place))}, from {e(fmt_date(date))}</title></circle>')
        for lon, lat in attacks:
            x, y_ = fr.xy(lon, lat)
            layers.append(f'<circle class="attack" cx="{x:.1f}" cy="{y_:.1f}" r="3"/>')
        if lines:
            legend = ('<p class="legend"><span><i class="track"></i>the track, from the positions in the records</span>'
                      + ('<span><b class="attack"></b>an attack</span>' if attacks else "") + "</p>")
        else:
            legend = ('<p class="legend"><span><b class="stop"></b>a station</span><span><i class="leg"></i>from one station to the '
                      'next, a straight line: not the route</span></p>')
        return ("<h2>The map</h2>\n" + fr.svg(layers, f"{s['name']}: where the records place it") + legend +
                f'<p class="small muted">Every position as the records give it; the full map, with each position\'s page, is '
                f'<a href="../subject.html?s={e(s["id"])}">on the site</a>. Land is today\'s coastline (Natural Earth); the '
                f'scale holds at the map\'s middle latitude.</p>')

    # ── indexes ──

    def index(self, collections):
        sections, toc = [], []
        for kind, title, _ in KINDS:
            subs = sorted((s for s in self.listed if s["kind"] == kind), key=lambda s: (s.get("hull") or "", s.get("first") or "", s["name"]))
            if kind == "boat":
                subs.sort(key=lambda s: int(re.sub(r"\D", "", s.get("hull") or "0") or 0))
            if not subs:
                continue
            toc.append(f'<li><a href="#{kind}">{title}</a> <span class="count">{len(subs)}</span></li>')
            trs = []
            for s in subs:
                theatre = THEATRES.get(s.get("theatre"), "")
                trs.append(f'<tr data-q="{e((s["name"] + " " + s.get("short", "") + " " + s.get("plain", "") + " " + theatre + " " + " ".join(self.subject_files.get(s["id"], []))).lower())}">'
                           f'<td><a href="{e(s["id"])}.html">{e(s["name"])}</a></td>'
                           f'<td data-label="What" class="small what">{e(cap(s.get("plain") or ""))}</td>'
                           f'<td data-label="Dates" class="small">{e(span_words(s.get("first"), s.get("last")))}</td>'
                           f'<td data-label="Theatre" class="small">{e(theatre)}</td></tr>')
            sections.append(f'<section id="{kind}"><h2>{title} <span class="count">{len(subs)}</span></h2>\n'
                            '<table><thead><tr><th>Name</th><th>What</th><th>In the records</th><th>Theatre</th></tr></thead><tbody>\n'
                            + "\n".join(trs) + "</tbody></table></section>")
        engs = sorted(self.engagements, key=lambda g: g.get("from") or "")
        toc.append(f'<li><a href="#engagements">Engagements</a> <span class="count">{len(engs)}</span></li>')
        trs = [f'<tr data-q="{e((g["title"] + " " + (g.get("lede") or "") + " " + " ".join(g.get("participants") or []) + " " + THEATRES.get(g.get("theater"), "")).lower())}">'
               f'<td><a href="engagement-{e(g["id"])}.html">{e(g["title"])}</a></td>'
               f'<td data-label="What" class="small what">{e(g.get("lede") or "")[:400]}</td>'
               f'<td data-label="Dates" class="small">{e(span_words(g.get("from"), g.get("to")))}</td>'
               f'<td data-label="Theatre" class="small">{e(THEATRES.get(g.get("theater"), ""))}</td></tr>' for g in engs]
        sections.append('<section id="engagements"><h2>Engagements <span class="count">' + str(len(engs)) + '</span></h2>\n'
                        '<table><thead><tr><th>Engagement</th><th>What</th><th>When</th><th>Theatre</th></tr></thead><tbody>\n'
                        + "\n".join(trs) + "</tbody></table></section>")
        n_other, n_fronts, n_sil, n_ins, n_roads = collections
        body = f"""<p>Every ship, unit and convoy the <a href="{e(REPO)}">WWII unit records</a> follow, and every engagement,
each on a plain page: what it was, the dates its records cover, what has been transcribed and how far along it is, its
files to download, the archive items it cites (each linked to the archive's own page) and how to cite it. The records
are CSV and YAML under <a href="{e(LICENSE)}">CC BY 4.0</a>; the fields are in
<a href="{e(REPO)}/blob/main/SCHEMA.md">SCHEMA.md</a>, every source in
<a href="{e(REPO)}/blob/main/SOURCES.yml">SOURCES.yml</a>, and every report found or still to find in
<a href="{e(REPO)}/blob/main/inventory.yml">inventory.yml</a>. The same records are drawn on maps and timelines in
<a href="../index.html"><i>Charting WWII History</i></a>.</p>
<h2>Maps</h2>
<ul class="browse">
<li><a href="fronts.html">The front in Europe, day by day, traced from the situation maps</a> <span class="count">{n_fronts} days</span></li>
<li><a href="roads-oss967.html">Roads and landing places of Algeria and Tunisia, 1942 (OSS Map 967), traced</a> <span class="count">{n_roads} roads</span></li>
</ul>
<p class="small muted">Each boat, ship, unit and battalion also has its own map, on its page.</p>
<h2>Collections</h2>
<ul class="browse">
<li><a href="other-side.html">The other side's records, in the original and in translation</a> <span class="count">{n_other:,}</span></li>
<li><a href="silhouettes.html">Recognition silhouettes</a> <span class="count">{n_sil}</span></li>
<li><a href="insignia.html">Shoulder sleeve insignia</a> <span class="count">{n_ins}</span></li>
</ul>
<h2>Browse</h2>
<ul class="browse">{"".join(toc)}
<li><a href="years.html">By year</a></li><li><a href="kinds.html">By kind of record</a></li><li><a href="archives.html">By archive</a></li></ul>
<h2>Search</h2>
<p><label for="q" class="small muted">A name, a hull number, a place, a theatre or a kind of record (<i>stations</i>,
<i>positions</i>, <i>japanese</i>)</label><br><input id="q" class="search" type="search" autocomplete="off"
placeholder="BANG, SS-385, Anzio, morning report…"></p>
<p id="hits" class="small muted" aria-live="polite"></p>
{chr(10).join(sections)}
<h2>Download everything, and cite it</h2>
<p>The whole dataset: <a href="{e(REPO)}/archive/refs/heads/main.zip">a ZIP of the repository</a>, or
<code>git clone {e(REPO)}.git</code>. GitHub's <i>Cite this repository</i> gives the citation from
<a href="{e(REPO)}/blob/main/CITATION.cff">CITATION.cff</a>.</p>
{cite_block("", "")}
<script>
// The filter: hides the rows whose words don't hold every word typed. The page reads whole without it.
(() => {{
  const q = document.getElementById("q"), hits = document.getElementById("hits");
  const rows = [...document.querySelectorAll("tr[data-q]")];
  q.addEventListener("input", () => {{
    const words = q.value.toLowerCase().split(/\\s+/).filter(Boolean);
    let n = 0;
    for (const r of rows) {{ const on = words.every(w => r.dataset.q.includes(w)); r.hidden = !on; n += on; }}
    for (const s of document.querySelectorAll("main section")) s.hidden = !s.querySelector("tr[data-q]:not([hidden])");
    hits.textContent = words.length ? `${{n}} of ${{rows.length}}` : "";
  }});
}})();
</script>"""
        desc = ("Transcribed WWII unit and ship records: US submarine war patrol reports, ships' war diaries, Army morning "
                "reports, Navy muster rolls, the Imperial Japanese Navy's records in the original and in translation, "
                "and Twelfth Army Group's daily fronts. Every row cites its archive page. CSV and YAML, CC BY 4.0.")
        ld = {"@context": "https://schema.org", "@type": "Dataset", "@id": DATASET_ID, "name": "WWII unit records",
              "alternateName": "Charting WWII History: the records", "description": desc, "url": CAT_URL,
              "sameAs": [REPO, *([f"https://doi.org/{release()[1]}"] if release()[1] else [])], "license": LICENSE, "isAccessibleForFree": True,
              "creator": [{"@type": "Person", "name": "Eric Hutchins"}],
              "contributor": [{"@type": "Organization", "name": "Claude (Anthropic)"}],
              "keywords": ["World War II", "submarine war patrol reports", "war diaries", "morning reports",
                           "muster rolls", "Imperial Japanese Navy", "JACAR", "situation maps", "historical GIS",
                           "military history", "genealogy"],
              "temporalCoverage": "1940-01-01/1945-12-31", "version": release()[0] or None,
              "identifier": f"https://doi.org/{release()[1]}" if release()[1] else None,
              "distribution": [{"@type": "DataDownload", "contentUrl": f"{REPO}/archive/refs/heads/main.zip",
                                "encodingFormat": "application/zip"}],
              "hasPart": [{"@type": "Dataset", "name": s["name"], "url": CAT_URL + s["id"] + ".html"} for s in self.listed]}
        self.write("index.html", page("index.html", "The records", desc, [], body, ld,
                                      "A plain catalogue of the transcribed records: every ship, unit, convoy and engagement, its files and its sources."))

    def years(self):
        by = defaultdict(list)
        for s in self.listed:
            a, b = (s.get("first") or "")[:4], (s.get("last") or "")[:4]
            if a.isdigit():
                for y in range(int(a), int(b if b.isdigit() else a) + 1):
                    by[y].append(s)
        for g in self.engagements:
            y = (g.get("from") or "")[:4]
            if y.isdigit():
                by[int(y)].append({"id": "engagement-" + g["id"], "name": g["title"], "kind": "engagement",
                                   "first": g.get("from"), "last": g.get("to")})
        secs = []
        for y in sorted(by):
            lis = "".join(f'<li><a href="{e(s["id"])}.html">{e(s["name"])}</a> <span class="muted small">'
                          f'{e(span_words(s.get("first"), s.get("last")))}</span></li>'
                          for s in sorted(by[y], key=lambda s: (s.get("first") or "", s["name"])))
            secs.append(f'<h2 id="y{y}">{y} <span class="count">{len(by[y])}</span></h2>\n<ul class="small">{lis}</ul>')
        body = '<ul class="browse">' + "".join(f'<li><a href="#y{y}">{y}</a></li>' for y in sorted(by)) + "</ul>\n" + "\n".join(secs)
        self.write("years.html", page("years.html", "By year", "The ships, units and engagements in the WWII unit records, "
                                      "by the years their records cover.", [("index.html", "The records")], body))

    def kinds(self):
        by = defaultdict(list)
        for s in self.listed:
            for k in self.subject_files.get(s["id"], []):
                by[k].append(s)
        secs = []
        for k in sorted(by, key=lambda k: -len(by[k])):
            lis = "".join(f'<li><a href="{e(s["id"])}.html">{e(s["name"])}</a> <span class="muted small">'
                          f'{(s.get("records") or {}).get(k, 0):,}</span></li>' for s in sorted(by[k], key=lambda s: s["name"]))
            secs.append(f'<h2 id="{e(k)}">{e(cap(COUNTS.get(k, k.replace("_", " "))))} <span class="count">{len(by[k])}</span></h2>\n'
                        f'<ul class="small">{lis}</ul>')
        body = ('<p>What has been transcribed, by kind, and for whom: each subject with its number of rows.</p>\n<ul class="browse">'
                + "".join(f'<li><a href="#{e(k)}">{e(COUNTS.get(k, k.replace("_", " ")))}</a></li>' for k in sorted(by, key=lambda k: -len(by[k])))
                + "</ul>\n" + "\n".join(secs))
        self.write("kinds.html", page("kinds.html", "By kind of record", "The WWII unit records by what has been "
                                      "transcribed: positions, attack sheets, stations, Japanese records and more.",
                                      [("index.html", "The records")], body))

    def archives(self):
        by = defaultdict(set)
        for sid, c in self.subject_cites.items():
            for src in c.by:
                by[src].add(sid)
        names = {s["id"]: s["name"] for s in self.listed}
        names.update({"engagement-" + g["id"]: g["title"] for g in self.engagements})
        secs = []
        for src in sorted(by, key=lambda x: (-len(by[x]), x)):
            s = self.sources.get(src) or {}
            head = f'<a href="{e(s["url"])}">{e(s.get("title") or src)}</a>' if s.get("url") else e(s.get("title") or src)
            lis = "".join(f'<li><a href="{e(x)}.html">{e(names.get(x, x))}</a></li>' for x in sorted(by[src], key=lambda x: names.get(x, x)))
            meta = " · ".join(x for x in (s.get("held"), s.get("kind"), s.get("rights")) if x)
            secs.append(f'<h2 id="{e(src)}">{head} <span class="count">{len(by[src])}</span></h2>\n'
                        f'<p class="small muted">{e(str(meta))}</p><ul class="small">{lis}</ul>')
        body = ("<p>Every archive, series, book and site the records cite, and the subjects and engagements that cite it. "
                f'The bibliography in full, with each source\'s terms, is <a href="{e(REPO)}/blob/main/SOURCES.yml">SOURCES.yml</a>.</p>\n'
                + "\n".join(secs))
        self.write("archives.html", page("archives.html", "By archive", "The archives, series and books the WWII unit "
                                         "records cite, and which ships, units and engagements cite each.",
                                         [("index.html", "The records")], body))

    def run(self):
        if self.out.exists():
            shutil.rmtree(self.out)
        self.out.mkdir(parents=True)
        self.write("catalogue.css", CSS + MAP_CSS)
        for s in self.listed:
            self.subject(s)
        for g in self.engagements:
            self.engagement(g)
        cols = (self.other_side(), self.fronts(), self.silhouettes(), self.insignia(), self.roads())
        self.index(cols)
        self.years()
        self.kinds()
        self.archives()


def sitemap(b, path):
    """The site's pages (a redirect and a page that needs its address's query left out; each theatre, engagement and
    subject by its address instead) and the catalogue's, for the search engines: the site is a project page, so the
    sitemap sits at its root (BASE) and covers everything under it"""
    site = []
    for p in sorted((KIT / "site").glob("*.html")):
        t = p.read_text(encoding="utf-8")
        if 'http-equiv="refresh"' in t or "location.replace" in t or p.name in ("engagement.html", "subject.html", "theatre.html"):
            continue
        site.append(SITE_URL + ("" if p.name == "index.html" else p.name))
    site += [SITE_URL + f"theatre.html?t={t}" for t in ("pacific", "europe", "mediterranean", "atlantic")]
    site += [SITE_URL + f"engagement.html?e={g['id']}" for g in b.engagements]
    site += [SITE_URL + f"subject.html?s={s['id']}" for s in b.listed]
    urls = site + [CAT_URL + ("" if n == "index.html" else n) for n in sorted(b.written)]
    body = "".join(f"  <url><loc>{html.escape(u)}</loc></url>\n" for u in urls)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                    f"{body}</urlset>\n", encoding="utf-8")
    return len(urls)


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--out", type=Path, default=KIT / "site" / "catalogue", help="where to write the pages")
    ap.add_argument("--sitemap", type=Path, help="also write a sitemap of the site and the catalogue here")
    a = ap.parse_args()
    b = Build(a.out)
    b.run()
    print(f"catalogue: {len(b.written)} pages ({len(b.listed)} subjects, {len(b.engagements)} engagements) -> {records.rel(a.out)}")
    if a.sitemap:
        print(f"sitemap: {sitemap(b, a.sitemap)} addresses -> {a.sitemap}")


if __name__ == "__main__":
    main()
