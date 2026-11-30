"""A return voyage told from its evidence, for a book's "How we know" spread: the evidence board's parts (a typed
record strip, a newspaper clipping as typed or as its scan, the links between them drawn by their basis, the key),
the ocean map, the map ashore with the separation centre's mark (a ring round a star), and the days strip. A book's
own script for each man supplies the records, clippings and dates and writes the SVGs; this module only draws."""
import math
from datetime import date
from html import escape
from pathlib import Path

import yaml

from wwiibook import geo, mapmarks, paths, solid
from wwiibook.solid import mix

INK, MUTED, RULE, PAPER, LAND = "#000000", "#5d675b", "#c4cbbf", "#fbfaf6", "#e6e8e1"
NEWS, CARD = "#f1ede2", "#f6f4ec"
SANS = mapmarks.DISPLAY
TYPED = "TT2020 Style E, Courier Prime, monospace"
SERIF = "Libertinus Serif, Georgia, serif"
FULL = 522.0                     # the text block with no note column (612 - 54 - 36)
COLUMN = (FULL - 12) / 2
DOTTED = mix(INK, 0.8, PAPER)


def t(x, y, s, size=6.5, anchor="start", font=SANS, italic=False, weight="normal", fill=INK, halo=False):
    st = ' font-style="italic"' if italic else ""
    h = f' stroke="{PAPER}" stroke-width="2" stroke-linejoin="round" paint-order="stroke"' if halo else ""
    return (f'<text x="{x:.1f}" y="{y:.1f}" font-family="{font}" font-size="{size}" text-anchor="{anchor}" '
            f'font-weight="{weight}" fill="{fill}"{st}{h}>{escape(s)}</text>')


def svg(w, h, body):
    return solid.svg(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.1f} {h:.1f}" width="{w:.1f}" '
                     f'height="{h:.1f}"><rect width="{w:.1f}" height="{h:.1f}" fill="{PAPER}"/>'
                     + "\n".join(body) + "</svg>", PAPER)


def silhouette(key, x0, y0, length_pt, colour=INK, outline=False):
    """A kit silhouette, stern at x0, waterline at y0. outline: drawn open (a ship we don't place him on)."""
    sil = yaml.safe_load((paths.records() / "silhouettes" / "silhouettes.yml").read_text())["ships"][key]
    L = float(sil["length"])
    k = length_pt / L
    paint = f'fill="{PAPER}" stroke="{colour}" stroke-width="0.6"' if outline else f'fill="{colour}"'
    out = []
    for p in sil["parts"]:
        if p[0] == "poly":
            d = "M" + " L".join(f"{x0 + x * k:.2f},{y0 - y * k:.2f}" for x, y in p[1]) + "Z"
            out.append(f'<path d="{d}" {paint}/>')
        elif p[0] == "mast":
            _, x, top, base, w = p
            out.append(f'<rect x="{x0 + (x - w / 2) * k:.2f}" y="{y0 - top * k:.2f}" width="{max(w * k, 0.5):.2f}" '
                       f'height="{(top - base) * k:.2f}" fill="{colour}"/>')
        elif p[0] == "box":
            _, a, b, top, base = p
            out.append(f'<rect x="{x0 + a * k:.2f}" y="{y0 - top * k:.2f}" width="{(b - a) * k:.2f}" '
                       f'height="{(top - base) * k:.2f}" {paint}/>')
    return out, k, L


def scale_ft(x, y, k, feet=100):
    bar = feet * k
    return [f'<path d="M{x:.1f},{y:.1f} h{bar:.1f} M{x:.1f},{y - 2:.1f} v4 M{x + bar:.1f},{y - 2:.1f} v4" '
            f'stroke="{INK}" stroke-width="0.6" fill="none"/>', t(x + bar + 3, y + 2, f"{feet} ft", 5.5, fill=MUTED)]


def star(cx, cy, r, fill=INK):
    pts = []
    for i in range(10):
        a = math.radians(-90 + i * 36)
        rr = r if i % 2 == 0 else r * 0.42
        pts.append(f"{cx + rr * math.cos(a):.2f},{cy + rr * math.sin(a):.2f}")
    return f'<polygon points="{" ".join(pts)}" fill="{fill}"/>'


def separation_mark(cx, cy, r=4.6):
    """The new mark: where he left the service. A ring, as the discharge button's ring, round a star."""
    return (f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r + 1.2:.1f}" fill="{PAPER}"/>'
            f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r:.1f}" fill="{PAPER}" stroke="{INK}" stroke-width="1"/>'
            + star(cx, cy, r * 0.72))


# ---------------------------------------------------------------- the board's parts
def record_card(x, y, w, head, sub, lines, cite, size=7.2):
    """A strip of a typed record. lines: (text, style), style '', 'him', 'mate', 'struck', 'gap', 'stamp'.
    Returns (svg, height, {style: (y, right edge)})."""
    out, marks = [], {}
    out.append(t(x, y, head, 7.4, weight="bold"))
    out.append(t(x, y + 9, sub, 6.2, italic=True, fill=MUTED))
    top, lh = y + 15, size * 1.45
    h = 12 + lh * len(lines)
    out.append(f'<rect x="{x:.1f}" y="{top:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{CARD}" stroke="{RULE}" '
               'stroke-width="0.6"/>')
    cw = size * 0.6
    for i, (s, style) in enumerate(lines):
        ly = top + 13 + i * lh
        if style == "gap":
            out.append(t(x + 8, ly, s or "        . . .", size, font=TYPED, fill=MUTED))
            continue
        if style == "stamp":
            out.append(f'<rect x="{x + w - 8 - len(s) * cw - 6:.1f}" y="{ly - size - 1:.1f}" '
                       f'width="{len(s) * cw + 8:.1f}" height="{size + 5:.1f}" rx="2" fill="none" stroke="{MUTED}" '
                       'stroke-width="0.8"/>')
            out.append(t(x + w - 10, ly, s, size, "end", font=TYPED, fill=MUTED))
            marks["stamp"] = (ly - size / 2, x + w - 8 - len(s) * cw - 6)
            continue
        out.append(t(x + 8, ly, s, size, font=TYPED, fill=MUTED if style == "struck" else INK))
        tw = len(s) * cw
        if style == "struck":
            out.append(f'<line x1="{x + 6:.1f}" y1="{ly - 2.4:.1f}" x2="{x + 10 + tw:.1f}" y2="{ly - 2.4:.1f}" '
                       f'stroke="{MUTED}" stroke-width="0.7"/>')
        if style in ("him", "mate"):
            sw, dash = (1.4, "") if style == "him" else (0.7, ' stroke-dasharray="2 1.2"')
            out.append(f'<rect x="{x + 4:.1f}" y="{ly - size - 0.8:.1f}" width="{tw + 8:.1f}" height="{size + 3.3:.1f}" '
                       f'fill="none" stroke="{INK}" stroke-width="{sw}"{dash}/>')
            marks.setdefault(style, (ly - size * 0.4, x + 12 + tw))
            marks.setdefault(style + "s", []).append((ly - size * 0.4, x + 12 + tw))
    out.append(t(x, top + h + 9, cite, 5.6, italic=True, fill=MUTED))
    return out, top + h + 9 - y, marks


def clipping(x, y, w, paper, town, date_, lines, cite, verdict=None):
    """A newspaper clipping set in its words: the paper, its town, the date. verdict: a word under it (for, against)."""
    out = []
    lh = 9.2
    h = 31 + lh * len(lines)
    out.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{NEWS}" stroke="{RULE}" '
               'stroke-width="0.6"/>')
    out.append(t(x + 7, y + 11, paper, 7.2, font=SERIF, weight="bold"))
    out.append(t(x + 7, y + 19.5, town, 6, font=SERIF, italic=True, fill=MUTED))
    out.append(t(x + w - 7, y + 19.5, date_, 6, font=SERIF, italic=True, anchor="end", fill=MUTED))
    out.append(f'<line x1="{x + 7:.1f}" y1="{y + 23:.1f}" x2="{x + w - 7:.1f}" y2="{y + 23:.1f}" stroke="{MUTED}" '
               'stroke-width="0.4"/>')
    for i, (s, em) in enumerate(lines):
        out.append(t(x + 7, y + 33 + i * lh, s, 7.3, font=SERIF, weight="bold" if em else "normal",
                     fill=INK if em else MUTED))
    out.append(t(x, y + h + 8, cite, 5.6, italic=True, fill=MUTED))
    if verdict:
        out.append(t(x + w, y + h + 8, verdict, 5.8, "end", italic=True, weight="bold", fill=INK))
    return out, h


def to_find(x, y, w, h, title, lines):
    """A slot for a clipping still to be found: dashed, with what to search for."""
    out = [f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="none" stroke="{MUTED}" '
           'stroke-width="0.7" stroke-dasharray="3 2"/>',
           t(x + 7, y + 12, title, 7, weight="bold", fill=MUTED)]
    for i, s in enumerate(lines):
        out.append(t(x + 7, y + 23 + i * 8.6, s, 6.4, italic=True, fill=MUTED))
    return out


def link(x1, y1, x2, y2, basis="reported", label=None, lx=None, ly=None):
    dash = "" if basis == "reported" else ' stroke-dasharray="3.2 2"'
    colour = INK if basis == "reported" else MUTED
    mx = (x1 + x2) / 2
    d = f"M{x1:.1f},{y1:.1f} C{mx:.1f},{y1:.1f} {mx:.1f},{y2:.1f} {x2:.1f},{y2:.1f}"
    out = [f'<path d="{d}" fill="none" stroke="{colour}" stroke-width="0.9"{dash}/>',
           f'<circle cx="{x2:.1f}" cy="{y2:.1f}" r="1.6" fill="{colour}"/>']
    if label:
        out.append(t(lx if lx is not None else mx, ly if ly is not None else (y1 + y2) / 2 - 3, label, 5.8,
                     "middle", italic=True, fill=colour, halo=True))
    return out


def key(y, items):
    """The board's key along its foot. items: 'reported', 'inferred', 'him', 'mate', 'find' with their words."""
    out, x = [], 0.0
    for kind, words in items:
        if kind in ("reported", "inferred"):
            dash = "" if kind == "reported" else ' stroke-dasharray="3.2 2"'
            out.append(f'<line x1="{x:.1f}" y1="{y - 2:.1f}" x2="{x + 16:.1f}" y2="{y - 2:.1f}" '
                       f'stroke="{INK if kind == "reported" else MUTED}" stroke-width="0.9"{dash}/>')
            x += 20
        else:
            sw, dash = {"him": (1.4, ""), "mate": (0.7, ' stroke-dasharray="2 1.2"'),
                        "find": (0.7, ' stroke-dasharray="3 2"')}[kind]
            out.append(f'<rect x="{x:.1f}" y="{y - 7:.1f}" width="20" height="8" fill="none" stroke="{INK}" '
                       f'stroke-width="{sw}"{dash}/>')
            x += 24
        out.append(t(x, y, words, 6, fill=MUTED))
        x += len(words) * 2.9 + 16
    return out


# ---------------------------------------------------------------- maps
def gc(a, b, n=60):
    lo1, la1, lo2, la2 = map(math.radians, (*a, *b))
    p1 = (math.cos(la1) * math.cos(lo1), math.cos(la1) * math.sin(lo1), math.sin(la1))
    p2 = (math.cos(la2) * math.cos(lo2), math.cos(la2) * math.sin(lo2), math.sin(la2))
    w = math.acos(sum(x * y for x, y in zip(p1, p2)))
    out = []
    for i in range(n + 1):
        f = i / n
        s1, s2 = math.sin((1 - f) * w) / math.sin(w), math.sin(f * w) / math.sin(w)
        x, y, z = (s1 * u + s2 * v for u, v in zip(p1, p2))
        out.append((math.degrees(math.atan2(y, x)), math.degrees(math.atan2(z, math.hypot(x, y)))))
    return out


def nm(a, b):
    lo1, la1, lo2, la2 = map(math.radians, (*a, *b))
    c = math.sin(la1) * math.sin(la2) + math.cos(la1) * math.cos(la2) * math.cos(lo2 - lo1)
    return math.degrees(math.acos(min(1.0, c))) * 60


def unwrap(pts):
    """Longitudes made continuous (a Pacific crossing runs past 180)."""
    out, prev = [], None
    for lon, lat in pts:
        if prev is not None:
            while lon - prev > 180:
                lon -= 360
            while lon - prev < -180:
                lon += 360
        out.append((lon, lat))
        prev = lon
    return out


class Map:
    def __init__(self, box, width, pacific=False, land=False, names=True):
        self.box, self.pacific = box, pacific
        self.frame = geo.fit(box, width, pad=0.0)
        self.w, self.h = self.frame.width, self.frame.height
        self.body, self.over = [], []
        if land:                     # a map ashore: the engine's base, with state lines and lakes
            from wwiibook import cartography
            self.body, self.over = cartography.base(self.frame, 0.0, self.h, admin=True,
                                                    countries=("United States of America",) if names else ())
            return
        rings = geo.land_rings(box) if not pacific else self._pacific_rings(box)
        for r in rings:
            d = "M" + " L".join(f"{x:.1f},{y:.1f}" for x, y in (self.xy(lon, lat) for lon, lat in r)) + "Z"
            self.body.append(f'<path d="{d}" fill="{LAND}" stroke="{MUTED}" stroke-width="0.3"/>')

    @staticmethod
    def _pacific_rings(box):
        """Land for a box whose longitudes run past 180 (lon0 < 180 < lon1, given as lon1 > 180)."""
        lon0, lat0, lon1, lat1 = box
        east = geo.land_rings((lon0, lat0, 180.0, lat1))
        west = geo.land_rings((-180.0, lat0, lon1 - 360, lat1))
        seen = {len(r) for r in east}
        west = [[(lon + 360, lat) for lon, lat in r] for r in west if len(r) not in seen]
        return [unwrap(r) for r in east] + west

    def xy(self, lon, lat):
        if self.pacific and lon < 0:
            lon += 360
        return self.frame.xy(lon, lat)

    def path(self, pts, width=0.8, dash="4 2.2", colour=INK):
        d = "M" + " L".join(f"{x:.1f},{y:.1f}" for x, y in (self.xy(lon, lat) for lon, lat in pts))
        self.body.append(f'<path d="{d}" fill="none" stroke="{colour}" stroke-width="{width}" '
                         f'stroke-dasharray="{dash}" stroke-linejoin="round" stroke-linecap="round"/>')

    def point(self, p, name, when=None, anchor="start", dx=5, dy=3, open_=False, size=7):
        x, y = self.xy(*p)
        fill = PAPER if open_ else INK
        self.body.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="2" fill="{fill}" stroke="{INK}" stroke-width="0.7"/>')
        self.body.append(t(x + dx, y + dy, name, size, anchor, weight="bold", halo=True))
        for i, w in enumerate([when] if isinstance(when, str) else (when or [])):
            self.body.append(t(x + dx, y + dy + 7.5 * (i + 1), w, 6, anchor, italic=True, fill=MUTED, halo=True))

    def separation(self, p, lines, anchor="start", dx=9, dy=-3):
        x, y = self.xy(*p)
        self.body.append(separation_mark(x, y))
        for i, (s, bold) in enumerate(lines):
            self.body.append(t(x + dx, y + dy + 7.5 * i, s, 7 if i == 0 else 6, anchor,
                               weight="bold" if bold else "normal", italic=not bold, fill=INK if bold else MUTED,
                               halo=True))

    def note(self, p, lines, anchor="middle"):
        x, y = self.xy(*p)
        for i, s in enumerate(lines):
            self.body.append(t(x, y + 8 * i, s, 6.3, anchor, italic=True, fill=MUTED, halo=True))

    def marks(self, north=(16, 22), scale=(12, 48), medium="sea", max_len=80, anchor="start"):
        self.body.append(mapmarks.north(*north))
        pt_per_km = 1 / (self.frame.nm_per_pt() * 1.852)
        sb, _ = mapmarks.scale(*scale, pt_per_km, medium=medium, max_len=max_len, anchor=anchor)
        self.body.append(sb)

    def write(self, path):
        Path(path).write_text(svg(self.w, self.h, self.body + self.over))


# ---------------------------------------------------------------- the days strip
def days_strip(path, start, end, spans, events, sep_day, width=FULL, end_mark=None):
    """spans: (from, to, label, basis) with basis reported, inferred, assumed; events: (date, words, height)."""
    H = 92.0
    x0, x1 = 4.0, width - 4
    n = (end - start).days
    px = (x1 - x0) / n

    def X(d):
        return x0 + (d - start).days * px

    by = 42
    dd = ['<defs><pattern id="hatch" width="4" height="4" patternUnits="userSpaceOnUse" '
          f'patternTransform="rotate(45)"><rect width="4" height="4" fill="{PAPER}"/>'
          f'<line x1="0" y1="0" x2="0" y2="4" stroke="{MUTED}" stroke-width="1.4"/></pattern></defs>']
    for a, z, label, basis in spans:
        fill = {"reported": INK, "inferred": "url(#hatch)", "assumed": PAPER}[basis]
        stroke = INK if basis != "inferred" else MUTED
        dash = ' stroke-dasharray="2 1.4"' if basis == "assumed" else ""
        dd.append(f'<rect x="{X(a):.1f}" y="{by:.1f}" width="{X(z) - X(a):.1f}" height="9" fill="{fill}" '
                  f'stroke="{stroke}" stroke-width="0.6"{dash}/>')
        if label:
            dd.append(t((X(a) + X(z)) / 2, by + 6.8, label, 5.6, "middle", italic=True,
                        fill=PAPER if basis == "reported" else INK, halo=basis != "reported"))
    d = start
    while d <= end:
        x = X(d)
        tall = d.day in (1, 10, 20) or d == start
        dd.append(f'<line x1="{x:.1f}" y1="{by + 11:.1f}" x2="{x:.1f}" y2="{by + (16 if tall else 13):.1f}" '
                  f'stroke="{MUTED}" stroke-width="0.4"/>')
        if tall:
            dd.append(t(x, by + 24, str(d.day), 5.8, "middle", fill=MUTED))
        if d.day == 1 or d == start:
            dd.append(t(x, by + 33, d.strftime("%B %Y" if d == start else "%B"), 6, fill=MUTED))
        d = date.fromordinal(d.toordinal() + 1)
    for d, s, up in events:
        x = X(d)
        dd.append(f'<line x1="{x:.1f}" y1="{by - up + 2:.1f}" x2="{x:.1f}" y2="{by:.1f}" stroke="{INK}" '
                  'stroke-width="0.5"/>')
        right = x > width - 110
        dd.append(t(x - 2 if right else x, by - up, s, 6.3, "end" if right else "start", weight="bold"))
    if sep_day:
        dd.append(separation_mark(X(sep_day), by + 4.5, 4))
    ky = H - 6
    dd.append(f'<rect x="{x0:.1f}" y="{ky - 7:.1f}" width="14" height="7" fill="{INK}"/>')
    dd.append(t(x0 + 18, ky, "a record puts him there", 6, fill=MUTED))
    dd.append(f'<rect x="{x0 + 100:.1f}" y="{ky - 7:.1f}" width="14" height="7" fill="url(#hatch)" stroke="{MUTED}" '
              'stroke-width="0.6"/>')
    dd.append(t(x0 + 118, ky, "inferred", 6, fill=MUTED))
    dd.append(f'<rect x="{x0 + 160:.1f}" y="{ky - 7:.1f}" width="14" height="7" fill="{PAPER}" stroke="{INK}" '
              'stroke-width="0.6" stroke-dasharray="2 1.4"/>')
    dd.append(t(x0 + 178, ky, "assumed: the way and the dates not recorded", 6, fill=MUTED))
    if sep_day:
        dd.append(separation_mark(x0 + 340, ky - 3, 3.6))
        dd.append(t(x0 + 348, ky, "separated from the service", 6, fill=MUTED))
    Path(path).write_text(svg(width, H, dd))


def clipping_image(x, y, w, path, paper, town, date_, cite, marks=(), verdict=None):
    """A clipping as the scan itself: its paper, town and date above, the image, and boxes over the names that
    matter. marks: (x0, y0, x1, y1, dashed) in the image's pixels."""
    import base64

    from PIL import Image
    im = Image.open(path)
    pw, ph = im.size
    k = (w - 2) / pw
    ih = ph * k
    data = base64.b64encode(Path(path).read_bytes()).decode()
    mime = "jpeg" if str(path).lower().endswith((".jpg", ".jpeg")) else "png"
    out = [t(x, y + 8, paper, 7.2, font=SERIF, weight="bold"),
           t(x + w, y + 8, f"{town} · {date_}", 6, "end", font=SERIF, italic=True, fill=MUTED),
           f'<rect x="{x:.1f}" y="{y + 12:.1f}" width="{w:.1f}" height="{ih + 2:.1f}" fill="#ffffff" stroke="{RULE}" '
           'stroke-width="0.6"/>',
           f'<image x="{x + 1:.1f}" y="{y + 13:.1f}" width="{w - 2:.1f}" height="{ih:.1f}" '
           f'href="data:image/{mime};base64,{data}"/>']
    for x0, y0, x1, y1, dashed in marks:
        dash = ' stroke-dasharray="2.4 1.4"' if dashed else ""
        out.append(f'<rect x="{x + 1 + x0 * k:.1f}" y="{y + 13 + y0 * k:.1f}" width="{(x1 - x0) * k:.1f}" '
                   f'height="{(y1 - y0) * k:.1f}" fill="none" stroke="{INK}" stroke-width="{0.8 if dashed else 1.4}"'
                   f'{dash}/>')
    out.append(t(x, y + 12 + ih + 10, cite, 5.6, italic=True, fill=MUTED))
    if verdict:
        out.append(t(x + w, y + 12 + ih + 10, verdict, 5.8, "end", italic=True, weight="bold"))
    return out, ih + 14
