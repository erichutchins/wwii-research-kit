"""Lifelines: a line a serviceman, 1940-1946, thin while his unit or ship was at home, a bar while it was overseas,
from the dated positions of his units or ships. Every end is cited or drawn as open, and every stretch that rests on an
assumption is hatched or dashed. A book supplies the lines' records and positions (`lifeline`) and sets the drawing
(`draw`) as a full-bleed spread: it names no one itself."""
from datetime import date, timedelta
from html import escape

T0, T1 = date(1940, 1, 1), date(1947, 1, 1)
INK, MUTED, RULE, PAPER = "#000000", "#5d675b", "#c4cbbf", "#fbfaf6"
FONT = "IBM Plex Sans Condensed, IBM Plex Sans, Arial Narrow, sans-serif"
ITALIC = ' font-style="italic"'


def d(s):
    return date.fromisoformat(s[:10])


def home(lon, lat):
    """In the continental United States or its coastal waters: the lifelines' thin line."""
    return -126 <= lon <= -65 and 24 <= lat <= 50


def region(lon, lat):
    """A plain name for where a position is, for the lifelines' labels (boxes, coarse on purpose)."""
    boxes = [("Britain", -8, 49.9, 2, 59), ("Hawaii", -161, 18, -154, 23), ("Panama", -82, 7, -77, 10.5),
             ("Normandy", -2, 48, 1.5, 50), ("Algeria", -2.5, 34, 8.4, 37.5), ("Tunisia", 8.4, 33, 11.5, 37.5),
             ("Sicily", 12, 36.5, 15.7, 38.4), ("Italy", 6.5, 37.8, 18.6, 47), ("Germany", 6.0, 47.2, 15, 55),
             ("France", -5, 42, 8.3, 51), ("Luxembourg", 5.7, 49.4, 6.6, 50.2), ("Czechoslovakia", 12, 48.5, 19, 51),
             ("New Caledonia", 163, -23, 168, -19), ("the Solomons", 155, -11, 163, -5), ("Saipan", 144, 13, 147, 16),
             ("Okinawa", 126, 25, 129, 28), ("Marshalls", 160, 5, 172, 13)]
    for name, a, b, c, e in boxes:
        if a <= lon <= c and b <= lat <= e:
            return name
    return None


def lifeline(key, m, pts, cover=()):
    """A line's runs, day by day from `m`'s start to its end: home, abroad, unplaced or open, each reported or assumed,
    with its first cite, its regions or patrols. `m` is the line's record (short, name, unit, kind: army, ship or
    seabees; start and end, each {date, what, cite, basis}, an end may say killed; marks; aboard {from}); `pts` its dated
    positions in order ({date, lon, lat, cite, place, assumed, patrol}); `cover` the intervals (from, to, assumed_until,
    assumed_from, cite) a unit's own records put the man with it: between them his place isn't the unit's."""
    start = d(m["start"]["date"]) if m["start"]["date"] else (d(pts[0]["date"]) - timedelta(days=90))
    last = d(pts[-1]["date"]) if pts else start
    end_known = d(m["end"]["date"]) if m["end"]["date"] else None
    cover = list(cover)
    marks = m.get("marks") or []
    abroad_marks = [d(x["date"]) for x in marks if x.get("abroad")]
    stop = min(end_known, T1) if end_known else max([last] + abroad_marks) + timedelta(days=60)   # an end past the axis
    ship = m["kind"] == "ship"
    aboard = m.get("aboard") or {}
    a_from = d(aboard["from"]) if aboard.get("from") else (d(pts[0]["date"]) if pts else None)
    days, i, prev = [], 0, None
    t = start
    while t <= stop:
        while i < len(pts) and d(pts[i]["date"]) <= t:
            prev = pts[i]
            i += 1
        nxt = pts[i] if i < len(pts) else None
        if prev is None or (a_from and t < a_from):
            state, basis = "unplaced", "reported" if m["start"]["date"] else "open"
        elif t > last:
            # past the last dated position: overseas still, as assumed, where a later record puts him abroad
            if any(t <= x for x in abroad_marks):
                state, basis = "abroad", "assumed"
            else:
                state, basis = "open", "open"
        else:
            state = "home" if home(prev["lon"], prev["lat"]) else "abroad"
            basis = "assumed" if prev["assumed"] else "reported"
            if ship and nxt and (d(nxt["date"]) - t).days > 45 and state == "home":
                state = "home"
            if cover:
                inside = [c for c in cover if c[0] <= t < c[1]]
                if not inside:
                    # between his units (a hospital, a depot): his own place isn't the unit's
                    both_abroad = nxt and not home(prev["lon"], prev["lat"]) and not home(nxt["lon"], nxt["lat"])
                    state, basis = ("abroad", "assumed") if both_abroad else ("unplaced", "reported")
                else:
                    c = inside[0]
                    if (c[2] and t < c[2]) or (c[3] and t >= c[3]):
                        basis = "assumed"
        days.append((t, state, basis, prev["cite"] if prev and state in ("home", "abroad") else None,
                     region(prev["lon"], prev["lat"]) if prev and state == "abroad" else None,
                     prev.get("patrol") if prev else None))
        t += timedelta(days=1)
    runs = []
    for t, state, basis, cite, reg, patrol in days:
        if runs and runs[-1]["state"] == state and runs[-1]["basis"] == basis:
            r = runs[-1]
            r["to"] = (t + timedelta(days=1)).isoformat()
            if cite and cite not in r["cites"] and len(r["cites"]) < 1:
                r["cites"].append(cite)
            if reg and (not r["regions"] or r["regions"][-1]["name"] != reg):
                r["regions"].append({"name": reg, "from": t.isoformat()})
            if patrol and (not r["patrols"] or r["patrols"][-1]["name"] != patrol):
                r["patrols"].append({"name": patrol, "from": t.isoformat()})
        else:
            runs.append({"state": state, "basis": basis, "from": t.isoformat(), "to": (t + timedelta(days=1)).isoformat(),
                         "cites": [cite] if cite else [], "regions": [{"name": reg, "from": t.isoformat()}] if reg else [],
                         "patrols": [{"name": patrol, "from": t.isoformat()}] if patrol else []})
    # the first dated position overseas, for the key: when his unit or ship was first abroad
    first_abroad = next((p for p in pts if not home(p["lon"], p["lat"]) and (not a_from or d(p["date"]) >= a_from)), None)
    last_pos = pts[-1] if pts else None
    return {"person": key, "short": m["short"], "name": m["name"], "unit": m["unit"], "start": m["start"],
            "end": m["end"], "marks": marks, "aboard": aboard, "runs": runs,
            "first_abroad": first_abroad and {k: first_abroad[k] for k in ("date", "place", "cite", "assumed")},
            "last_position": last_pos and {k: last_pos[k] for k in ("date", "place", "cite", "assumed")},
            "positions": len(pts)}


# ---------------------------------------------------------------- drawing
def x_of(t, x0, w):
    return x0 + w * (t - T0).days / (T1 - T0).days


def text(x, y, s, size=7.0, anchor="start", weight="normal", italic=False, fill=INK, halo=False):
    h = f' stroke="{PAPER}" stroke-width="2.2" stroke-linejoin="round" paint-order="stroke"' if halo else ""
    return (f'<text x="{x:.1f}" y="{y:.1f}" font-family="{FONT}" font-size="{size}" text-anchor="{anchor}" '
            f'font-weight="{weight}"{ITALIC if italic else ""} fill="{fill}"{h}>{escape(s)}</text>')


HATCH = ('<pattern id="hatch" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'
         f'<rect width="3.2" height="3.2" fill="{PAPER}"/><line x1="0" y1="0" x2="0" y2="3.2" stroke="{INK}" '
         'stroke-width="1.1"/></pattern>')


def fade(x1, x2, y, rising=False, steps=8):
    """A line that fades out (or in): short steps of falling opacity, drawn as vectors (a gradient would be a raster)."""
    out, w = [], (x2 - x1) / steps
    for k in range(steps):
        a = 0.75 * (1 - (k + 0.5) / steps)
        if rising:
            a = 0.75 * (k + 0.5) / steps
        g = round(255 * (1 - a))                         # opaque greys: the printer takes no transparency
        out.append(f'<rect x="{x1 + k * w:.2f}" y="{y - 0.8}" width="{w + 0.05:.2f}" height="1.6" '
                   f'fill="rgb({g},{g},{g})"/>')
    return "".join(out)


# The lifelines are set as a full-bleed spread: the figure runs across both pages from bleed edge to bleed edge (two
# Blurb magazine pages, 612 pt trim each, plus 9 pt bleed on each outside edge: 1242 pt), on a pale wash. The time axis
# keeps inside the grid's outside margins (36 pt from the trim), and no words are set within Blurb's 45 pt of the
# binding on either side (GUTTER, in the figure's own x): only bars, lines and rules cross the fold.
SPREAD, BLEED, OUTSIDE = 1242.0, 9.0, 36.0
GUTTER = (SPREAD / 2 - 45, SPREAD / 2 + 45)
WASH = "#efece3"


def clear_gutter(x, width, anchor="start"):
    """A label's x moved out of the binding strip, to the side of the fold its own mark is on."""
    x0 = x - width if anchor == "end" else x - width / 2 if anchor == "middle" else x
    if x0 + width <= GUTTER[0] or x0 >= GUTTER[1]:
        return x
    if x0 < SPREAD / 2:                    # its mark is on the verso's side of the fold: end the words before the strip
        return x + (GUTTER[0] - 2 - width - x0)
    return x + (GUTTER[1] + 2 - x0)


def draw(lines, width=SPREAD):
    """The lifelines as one SVG: a row a line, the years across, the war's dates for orientation, each run drawn by
    its state and basis (solid reported, hatched or dashed assumed, dotted or fading where open)."""
    row = 92 if len(lines) <= 3 else 64
    top, left = 46, BLEED + OUTSIDE
    height = top + row * len(lines) + 40
    w = width - left - (BLEED + OUTSIDE)
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">',
         f"<defs>{HATCH}</defs>", f'<rect width="{width}" height="{height}" fill="{WASH}"/>']
    # years
    for y in range(1940, 1948):
        x = x_of(date(y, 1, 1), left, w)
        o.append(f'<line x1="{x:.1f}" y1="{top - 14}" x2="{x:.1f}" y2="{height - 18}" stroke="{RULE}" stroke-width="0.6"/>')
        if y < 1947:
            o.append(text(clear_gutter(x + 4, 24), top - 18, str(y), 10, weight="bold"))
            for q in (4, 7, 10):
                xq = x_of(date(y, q, 1), left, w)
                o.append(f'<line x1="{xq:.1f}" y1="{top - 14}" x2="{xq:.1f}" y2="{top - 9}" stroke="{MUTED}" '
                         'stroke-width="0.5"/>')
    # the war's dates, for orientation (not the men's)
    for t, words in ((date(1941, 12, 7), "Pearl Harbor, 7 Dec 1941"), (date(1945, 5, 8), "VE Day"),
                     (date(1945, 8, 15), "VJ Day")):
        x = x_of(t, left, w)
        o.append(f'<line x1="{x:.1f}" y1="{top - 6}" x2="{x:.1f}" y2="{height - 18}" stroke="{MUTED}" '
                 'stroke-width="0.5" stroke-dasharray="1.5 2"/>')
        o.append(text(clear_gutter(x + 2, len(words) * 3.0), height - 12, words, 6.5, italic=True, fill=MUTED))
    for k, ln in enumerate(lines):
        y = top + row * k + row * 0.55
        o.append(text(left + 2, y - 15, ln["short"], 11, weight="bold"))
        o.append(text(left + 2 + 7.2 * len(ln["short"]) + 4, y - 15, ln["unit"], 7, fill=MUTED))
        lastx, lastword = -99.0, None
        for r in ln["runs"]:
            x1, x2 = x_of(d(r["from"]), left, w), x_of(d(r["to"]), left, w)
            if r["state"] == "abroad":
                h = 9
                fill = INK if r["basis"] == "reported" else "url(#hatch)"
                o.append(f'<rect x="{x1:.2f}" y="{y - h / 2:.2f}" width="{max(x2 - x1, 0.6):.2f}" height="{h}" '
                         f'fill="{fill}" stroke="{INK}" stroke-width="{0 if r["basis"] == "reported" else 0.5}"/>')
            elif r["state"] == "home":
                dash = "" if r["basis"] == "reported" else ' stroke-dasharray="3 2"'
                o.append(f'<line x1="{x1:.2f}" y1="{y}" x2="{x2:.2f}" y2="{y}" stroke="{INK}" stroke-width="1.6"{dash}/>')
            elif r["state"] == "unplaced":
                if r["basis"] == "open":
                    o.append(fade(x1, x2, y, rising=True))
                else:
                    o.append(f'<line x1="{x1:.2f}" y1="{y}" x2="{x2:.2f}" y2="{y}" stroke="{MUTED}" stroke-width="1.2" '
                             'stroke-dasharray="0.8 2.2" stroke-linecap="round"/>')
            elif r["state"] == "open":
                if ln["end"]["date"]:       # up to a family's date: dotted
                    o.append(f'<line x1="{x1:.2f}" y1="{y}" x2="{x2:.2f}" y2="{y}" stroke="{MUTED}" stroke-width="1.2" '
                             'stroke-dasharray="0.8 2.2" stroke-linecap="round"/>')
                else:
                    o.append(fade(x1, x2, y))
            # where: the region (army, seabees) or the patrol (a submarine's), at each change, under the bar
            if r["state"] == "abroad":
                labels = r["patrols"] or r["regions"]
                for lab in labels:
                    lx = x_of(d(lab["from"]), left, w)
                    words = lab["name"].replace("patrol-", "patrol ")
                    tx = clear_gutter(lx + 1, len(words) * 2.9)
                    if words == lastword or tx - lastx < 6:
                        continue
                    lastword = words
                    o.append(f'<line x1="{lx:.1f}" y1="{y + 5}" x2="{lx:.1f}" y2="{y + 9}" stroke="{INK}" stroke-width="0.4"/>')
                    o.append(text(tx, y + 15, words, 6.2, fill=INK))
                    lastx = tx + len(words) * 2.9
        # the ends: a tick at a cited date, a hollow tick for a family's date, a cross for killed in action
        for which in ("start", "end"):
            e = ln[which]
            if not e["date"] or d(e["date"]) >= T1:   # an end past the axis is listed, not drawn
                continue
            x = x_of(d(e["date"]) + (timedelta(days=1) if which == "end" else timedelta(0)), left, w)
            if e.get("killed"):
                o.append(f'<path d="M{x - 4:.1f},{y - 4} l8,8 M{x + 4:.1f},{y - 4} l-8,8" stroke="{INK}" stroke-width="1.4"/>')
            elif e["basis"] == "family":
                o.append(f'<rect x="{x - 1.5:.1f}" y="{y - 6}" width="3" height="12" fill="{PAPER}" stroke="{INK}" '
                         'stroke-width="0.8"/>')
            else:
                o.append(f'<rect x="{x - 1:.1f}" y="{y - 6}" width="2" height="12" fill="{INK}"/>')
        for mk in ln["marks"]:
            if not T0 <= d(mk["date"]) < T1:   # a mark past the axis is listed, not drawn
                continue
            x = x_of(d(mk["date"]), left, w)
            o.append(f'<circle cx="{x:.1f}" cy="{y}" r="2.6" fill="{PAPER}" stroke="{INK}" stroke-width="0.9"/>')
    o.append("</svg>")
    return "\n".join(o)
