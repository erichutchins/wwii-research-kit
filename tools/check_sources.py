# /// script
# requires-python = ">=3.9"
# dependencies = ["pyyaml"]
# ///
"""Cite every source: check that every citation in the records resolves to records/SOURCES.yml.

Each transcribed row names where it came from in a citation column (CITES below): a National
Archives page (rg38-74802746/p05), a JACAR reference code (jacar:C08030140600), a museum item
(ok45th-17552/p06), a URL... Every citation must match one entry's `match` pattern in SOURCES.yml,
and every row of a cited file must carry at least one. Files whose rows need no citation of their
own say why in UNCITED. The `sources:` lists in dives.yml, silhouettes.yml and the 3D models (models/*.yml) must name
SOURCES.yml entries, and every page a model says it was drawn from must resolve. Every
SOURCES.yml entry says what kind of source it is (`kind`, the vocabulary in records.SOURCE_KINDS; `of`, its author's
nationality, is optional), since the builds tag every row with both through its citation. And
records/inventory.yml must agree with the folders: every patrol folder listed as transcribed,
verified or mapped, and every patrol so listed present. And every ship.yml `silhouette:` must name a
ship profile in silhouettes.yml, every model's an entry there.
And every glossary entry (reference/glossary.yml) cites its source, checked by build_glossary.py.

  uv run tools/check_sources.py            check; exits 1 on an unresolved citation or an uncited row
  uv run tools/check_sources.py --fetch    also look up every cited National Archives item's title
                                           and series in the catalog -> records/citations.json

citations.json (generated) is what a page shows for a cited archive page: the item's own title,
its series, and the link to the page.
"""
import csv
import json
import re
import sys
from collections import Counter, defaultdict

import records
from records import RECORDS, REFERENCE, rel

# file name (or folder/name) -> the columns that cite the row's source
CITES = {
    "positions.csv": ["page"],
    "decklog.csv": ["ref"],         # a boat's deck-log transcription, cited by box (rg24-594258/box713)
    "depths.csv": ["page"],
    "layers.csv": ["page"],
    "attacks.csv": ["page"],
    "army/stations.csv": ["page"],
    "convoys/escort-routes.csv": ["source"],   # the escort command's monthly convoy statistics, per route
    "convoys/escort-months.csv": ["source"],   # and its month's totals
    "convoys/sailings.csv": ["source"],        # every convoy on its route charts and convoy tables
    "convoys/marks.csv": ["source"],           # the attacks and losses its charts and tables mark
    "convoys/attacked-ships.csv": ["source"],  # the Navy General Staff's daily summary of ships attacked
    "army/actions.csv": ["page"],
    "army/places.csv": ["source"],
    "roads/oss967-gcps.csv": ["source"],
    "roads/oss967-landings.csv": ["source"],
    "fronts/gcps.csv": ["source"],    # every situation map's towns (fronts/<map>-gcps.csv)
    "fronts/units.csv": ["map"],      # and its unit symbols (fronts/<map>-units.csv)
    "army/ships.csv": ["links"],
    "army/relations.csv": ["page"],
    "navy/relations.csv": ["page"],
    "air/raids.csv": ["page"],
    "air/airfields.csv": ["page"],
    "comsubpac/disposition.csv": ["page"],
    "comsubpac/task_organization.csv": ["page"],
    "comsubpac/changes.csv": ["page"],
    "comsubpac/log.csv": ["page"],
    "seabees/stations.csv": ["ref"],
    "seabees/places.csv": ["source"],
    "seabees/weather.csv": ["source"],
    "seabees/voyages.csv": ["ref"],
    "seabees/voyage_positions.csv": ["ref"],
    "jgrid/anchors.csv": ["source"],
    "naval-grid/anchors.csv": ["source"],
    "naval-grid/squares.csv": ["frames"],
    "bezugspunkte/anchors.csv": ["source"],
    "bezugspunkte/ausgabe4.csv": ["section_frame"],
    "bezugspunkte/feb1944.csv": ["frame"],
    "bezugspunkte/jan1944.csv": ["frame"],
    "engagements/positions.csv": ["ref"],
    "engagements/launches.csv": ["ref"],     # a carrier group's launches on the day, one row a launch
    "film/clips.csv": ["source"],
}
# files whose rows don't carry a citation of their own, and why
UNCITED = {
    "seafloor.csv": "dataset file: SOURCES.yml etopo1",
    "weather.csv": "dataset file: SOURCES.yml era5",
    "army/units.csv": "unit names and lineage; the stations give the pages",
    "seabees/parts.csv": "the battalions' parts and when they existed; each note cites its source",
    "seabees/units.csv": "battalion names and outlines, citing the stations' sources in the note",
    "army/routes.csv": "legs the reports don't trace (sea crossings, road moves), drawn as assumed; each note says how and from what",
    "fronts/sitmaps.csv": "the Library's catalogue of the situation maps (SOURCES.yml loc-12ag), written by loc_sitmaps.py",
}


def key(path):
    """'records/army/stations.csv' -> 'army/stations.csv'; 'records/engagements/<id>/positions.csv' ->
    'engagements/positions.csv'; 'records/boats/x/patrol-1/depths.csv' -> 'depths.csv'; 'records/fronts/<map>-units.csv'
    -> 'fronts/units.csv' (one pair of files a map)"""
    if path.parent.name == "fronts" and path.name.endswith(("-gcps.csv", "-units.csv")):
        return "fronts/" + path.name.rsplit("-", 1)[1]
    if path.parent.name == "fronts" and path.name.startswith("towns-"):   # a base sheet's towns: the gcps columns
        return "fronts/gcps.csv"
    for k in (f"{path.parent.name}/{path.name}", f"{path.parent.parent.name}/{path.name}"):
        if k in CITES or k in UNCITED:
            return k
    return path.name


def resolver(sources):
    pats = [(sid, re.compile(s["match"])) for sid, s in sources.items() if "match" in s]

    def resolve(cite):
        for sid, pat in pats:
            if pat.match(cite):
                return sid
        return None
    return resolve


def check_kinds(sources):
    """Every SOURCES.yml entry says what kind of source it is (`kind`, one of records.SOURCE_KINDS), and its author's
    nationality (`of`), when given, is a two-letter code: the builds tag every row with both through its citation."""
    out = []
    for sid, s in sources.items():
        if not isinstance(s, dict):
            continue
        kind = s.get("kind")
        if kind is None:
            out.append(f"SOURCES.yml: {sid} has no `kind` (one of {', '.join(sorted(records.SOURCE_KINDS))})")
        elif kind not in records.SOURCE_KINDS:
            out.append(f"SOURCES.yml: {sid} has kind {kind!r}, not one of {', '.join(sorted(records.SOURCE_KINDS))}")
        of = s.get("of")
        if of is not None and not re.fullmatch(r"[a-z]{2}", str(of)):
            out.append(f"SOURCES.yml: {sid} has of {of!r}; a nationality is a two-letter code (us, jp, de, it, uk, fr, ...)")
    return out


def main():
    sources = records.load_yaml(RECORDS / "SOURCES.yml")
    resolve = resolver(sources)
    used, bad, uncited, unknown_files = Counter(), [], defaultdict(int), []
    bad += check_kinds(sources)
    nara = defaultdict(set)   # catalog ID -> cited pages
    groups = defaultdict(set)  # catalog ID -> the record groups its citations claim (the "rg38-" before it)
    files = sorted(RECORDS.rglob("*.csv")) + sorted(REFERENCE.rglob("*.csv"))
    for path in files:
        k = key(path)
        if k in UNCITED:
            continue
        if k not in CITES:
            unknown_files.append(rel(path))
            continue
        with open(path, encoding="utf-8", newline="") as f:
            for n, row in enumerate(csv.DictReader(f), 2):
                cites = [c.strip() for col in CITES[k] for c in re.split(r"[;\s]+(?=https?://)|\s*;\s*", row.get(col) or "") if c.strip()]
                if not cites:
                    uncited[rel(path)] += 1
                for c in cites:
                    sid = resolve(c)
                    if sid is None:
                        bad.append(f"{rel(path)}:{n}: {c!r}")
                        continue
                    used[sid] += 1
                    catalog_item(c, nara, groups)
    # YAML files whose entries cite SOURCES.yml ids in a `sources:` list
    cited = [(p, c) for p in RECORDS.rglob("dives.yml") for c in records.load_yaml(p).get("context", [])]
    sil = RECORDS / "silhouettes" / "silhouettes.yml"
    if sil.exists():
        y = records.load_yaml(sil)
        cited += [(sil, c) for group in ("aircraft", "ships", "vehicles") for c in y.get(group, {}).values()]
    # the 3D models (records/models/*.yml): the sources they name, and every page in `drawn_from` or a part's `from`
    for path in sorted((RECORDS / "models").glob("*.yml")):
        y = records.load_yaml(path)
        cited.append((path, y))
        files.append(path)
        for c in model_pages(y):
            (used.update([resolve(c)]) if resolve(c) else bad.append(f"{rel(path)}: {c!r}"))
            catalog_item(c, nara, groups)
    for path, c in cited:
        if not c.get("sources"):
            bad.append(f"{rel(path)}: {c.get('name', c.get('event', '?'))} cites no source")
        for sid in c.get("sources", []):
            (used.update([sid]) if sid in sources else bad.append(f"{rel(path)}: source {sid!r} not in SOURCES.yml"))

    # the operations' Markdown (records/operations/<theater>/<id>.md): every citation and [[link]], and a citation on
    # every paragraph, checked by build_operations.py
    import build_operations
    _ops, chk = build_operations.build()
    bad += [f"operations: {p}" for p in chk.problems]
    for c in chk.cites:
        used[resolve(c)] += 1
    # the engagements and convoys (events.yml, claims.yml, convoy.md's ships, a patrol's japanese.yml), checked by
    # build_engagement.py, and the FRUPAC notes (a patrol's frupac.yml), each citing its map
    import build_engagement
    eb, _, _ = build_engagement.build()
    bad += [f"engagements: {p}" for p in eb.problems]
    yml = sorted(RECORDS.rglob("frupac.yml"))
    for path in yml:
        for n, row in enumerate(records.load_yaml(path) or [], 1):
            if not row.get("map"):
                uncited[rel(path)] += 1
            elif resolve(row["map"]) is None:
                bad.append(f"{rel(path)} #{n}: {row['map']!r}")
            else:
                eb.cited.append(row["map"])
    for c in eb.cited:
        used[resolve(c)] += 1
        catalog_item(c, nara, groups)
    files += yml
    # a patrol's awards (awards.yml), each citing its citation's transcription
    ayml = sorted(RECORDS.rglob("awards.yml"))
    for path in ayml:
        for n, row in enumerate(records.load_yaml(path) or [], 1):
            if not row.get("source"):
                uncited[rel(path)] += 1
            elif resolve(row["source"]) is None:
                bad.append(f"{rel(path)} #{n}: {row['source']!r}")
            else:
                used[resolve(row["source"])] += 1
    files += ayml
    # the glossary (reference/glossary.yml): every entry cites where its explanation comes from, checked by build_glossary
    import build_glossary
    _, gproblems, gcited = build_glossary.build()
    bad += [f"glossary: {p}" for p in gproblems]
    for c in gcited:
        used[resolve(c)] += 1
        catalog_item(c, nara, groups)
    # the Seabee battalions' projects (records/seabees/projects/*.md), checked by build_seabees.py
    import build_seabees
    sproblems, scited = build_seabees.check_projects()
    bad += [f"seabees projects: {p}" for p in sproblems]
    for c in scited:
        used[resolve(c)] += 1
        catalog_item(c, nara, groups)
    print(f"{sum(used.values())} citations in {len(files)} files, the engagements and the glossary, {len(nara)} National Archives items")
    for sid, n in used.most_common():
        print(f"  {n:6}  {sid}")
    unused = [s for s in sources if s not in used and "match" in sources[s]]
    if unused:
        print("SOURCES.yml entries no row cites (fine if a page or a dataset file uses them):", ", ".join(unused))
    for f in unknown_files:
        print(f"not checked: {f} (add it to CITES or UNCITED in tools/check_sources.py)")
    for f, n in uncited.items():
        print(f"UNCITED: {f}: {n} rows with no citation")
    for b in bad:
        print(f"UNRESOLVED: {b}")

    bad_inventory = check_inventory() + check_silhouette_links() + check_record_groups(groups)
    for b in bad_inventory:
        print(f"MISMATCH: {b}")
    if "--fetch" in sys.argv:
        fetch_titles(nara)
    sys.exit(1 if bad or uncited or unknown_files or bad_inventory else 0)


def model_pages(model):
    """The pages a 3D model cites: every `<id>/<page>` in its `drawn_from` and in the `from` of a part, wherever it is."""
    def froms(node):
        if isinstance(node, dict):
            for k, v in node.items():
                yield from ([str(v)] if k == "from" else froms(v))
        elif isinstance(node, list):
            for v in node:
                yield from froms(v)
    text = " ".join([*map(str, model.get("drawn_from") or []), *froms(model)])
    return re.findall(r"\b[a-z][a-z0-9-]*\d[a-z0-9-]*/[a-z]+\d+\b", text)


def catalog_item(cite, nara, groups):
    """Note a National Archives citation (rg38-74802746/p05): its item's cited pages, and the record group it claims."""
    m = re.match(r"^rg(\d+)-(\d+)/p(\d+)$", cite)
    if m:
        nara[m[2]].add(int(m[3]))
        groups[m[2]].add(int(m[1]))


def check_record_groups(groups):
    """A citation's prefix is its item's record group as the catalog gives it (citations.json, written by --fetch):
    rg38- for a war patrol report, never the catalog ID of the record group's own description (367)."""
    path = RECORDS / "citations.json"
    known = json.load(open(path)) if path.exists() else {}
    out = []
    for na_id, claimed in sorted(groups.items(), key=lambda kv: int(kv[0])):
        actual = (known.get(na_id) or {}).get("record_group")
        if actual is not None and claimed != {int(actual)}:
            out.append(f"catalog item {na_id} is in record group {actual} (citations.json), cited as "
                       + ", ".join(f"rg{g}-{na_id}" for g in sorted(claimed)))
    return out


def check_silhouette_links():
    """Every ship.yml `silhouette:` names a ship profile in silhouettes/silhouettes.yml, and every 3D model's an entry there."""
    path = RECORDS / "silhouettes" / "silhouettes.yml"
    shapes = records.load_yaml(path) if path.exists() else {}
    have = set(shapes.get("ships", {}))
    drawn = {k for group in ("aircraft", "ships", "vehicles") for k in (shapes.get(group) or {})}
    models = [(p, records.load_yaml(p).get("silhouette")) for p in sorted((RECORDS / "models").glob("*.yml"))]
    return [f"{rel(p)}: silhouette {s!r} is not in silhouettes.yml" for p, s in models if s and s not in drawn] + [
            f"{rel(d / 'ship.yml')}: silhouette {s!r} is not in silhouettes.yml"
            for d in records.vessels() for s in [records.load_yaml(d / "ship.yml").get("silhouette")] if s and s not in have]


def check_inventory():
    """inventory.yml's boats and patrols against records/boats/<hull>-<name>/patrol-N/."""
    inv = records.load_yaml(RECORDS / "inventory.yml")
    done = {"transcribed", "verified", "mapped"}
    listed = {(hull.lower(), n) for hull, b in inv.get("boats", {}).items()
              for n, p in (b.get("patrols") or {}).items() if p.get("status") in done}
    on_disk = {("-".join(d.name.split("-")[:2]), n) for d in records.vessels() if d.parent.name == "boats"
               for n in records.patrols(d.name)}
    return ([f"{h.upper()} patrol {n} is on disk but not listed as transcribed" for h, n in sorted(on_disk - listed)] +
            [f"{h.upper()} patrol {n} is listed as transcribed but has no folder" for h, n in sorted(listed - on_disk)])


def fetch_titles(nara):
    """records/citations.json: each cited catalog item's title, series and pages, from the catalog."""
    from nara import record
    path = RECORDS / "citations.json"
    old = json.load(open(path)) if path.exists() else {}
    out = {}
    for na_id in sorted(nara, key=int):
        item = old.get(na_id)
        if not item:
            r = record(na_id) or {}
            series = next((a for a in r.get("ancestors", []) if a.get("levelOfDescription") == "series"), {})
            group = next((a for a in r.get("ancestors", []) if a.get("levelOfDescription") == "recordGroup"), {})
            item = {"title": r.get("title", ""), "series": series.get("title", ""), "series_id": series.get("naId"),
                    "record_group": group.get("recordGroupNumber"), "url": f"https://catalog.archives.gov/id/{na_id}"}
            print(f"  {na_id}: {item['title'][:70]} [{item['series'][:50]}]")
        out[na_id] = {**item, "pages": sorted(nara[na_id])}
    records.write_json(path, out, indent=1, ensure_ascii=False)
    print(f"wrote {rel(path)} ({len(out)} items)")


if __name__ == "__main__":
    main()
