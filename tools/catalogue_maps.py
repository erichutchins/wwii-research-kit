# /// script
# requires-python = ">=3.9"
# dependencies = ["pyyaml"]
# ///
"""Static maps for the catalogue (tools/build_catalogue.py): SVG drawn at build time, so a catalogue page shows the
traced maps without a script.

A frame is an equirectangular view of a box (longitude scaled by the cosine of its middle latitude, so a short
distance is true in every direction near the middle and north is straight up). Land is Natural Earth's 1:10m, as the
site's pages draw it (world-atlas, the file the lint's land check caches in sources/lint/), cut to the frame and
thinned to the pixel. Every map has a north arrow and a scale bar (kilometres over statute miles, on land), and its
colours are the pages' CSS variables, so it follows light and dark mode.

  import catalogue_maps; f = catalogue_maps.Frame(box, 900); f.svg(layers, title)
"""
import json
import math
import urllib.request

import records

LAND_URL = "https://cdn.jsdelivr.net/npm/world-atlas@2/land-10m.json"   # the same file and cache as lint.py's land check
_LAND = None


def land_rings():
    """Natural Earth's 1:10m land as rings of (lon, lat) with their boxes, from the cache (fetched once); [] offline"""
    global _LAND
    if _LAND is not None:
        return _LAND
    cache = records.CACHE / "lint/land-10m.json"
    try:
        if not cache.exists():
            cache.parent.mkdir(parents=True, exist_ok=True)
            with urllib.request.urlopen(LAND_URL, timeout=60) as r:
                cache.write_bytes(r.read())
        topo = json.loads(cache.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        _LAND = []
        return _LAND
    sx, sy = topo["transform"]["scale"]
    tx, ty = topo["transform"]["translate"]
    arcs = []
    for arc in topo["arcs"]:
        x = y = 0
        pts = []
        for dx, dy in arc:
            x += dx
            y += dy
            pts.append((x * sx + tx, y * sy + ty))
        arcs.append(pts)
    out = []
    for g in topo["objects"]["land"]["geometries"]:
        for poly in (g["arcs"] if g["type"] == "MultiPolygon" else [g["arcs"]]):
            for ix in poly:
                pts = []
                for i in ix:
                    a = arcs[i] if i >= 0 else arcs[~i][::-1]
                    pts += a[1:] if pts else a
                xs, ys = [p[0] for p in pts], [p[1] for p in pts]
                out.append(((min(xs), min(ys), max(xs), max(ys)), pts))
    _LAND = out
    return out


def clip(pts, x0, y0, x1, y1):
    """A closed ring cut to a rectangle (Sutherland-Hodgman): what of the polygon lies inside"""
    def edge(points, inside, cross):
        res = []
        for i, cur in enumerate(points):
            prev = points[i - 1]
            if inside(cur):
                if not inside(prev):
                    res.append(cross(prev, cur))
                res.append(cur)
            elif inside(prev):
                res.append(cross(prev, cur))
        return res

    def at_x(x):
        return lambda p, q: (x, p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]))

    def at_y(y):
        return lambda p, q: (p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]), y)

    for inside, cross in ((lambda p: p[0] >= x0, at_x(x0)), (lambda p: p[0] <= x1, at_x(x1)),
                          (lambda p: p[1] >= y0, at_y(y0)), (lambda p: p[1] <= y1, at_y(y1))):
        if not pts:
            break
        pts = edge(pts, inside, cross)
    return pts


def nice(n):
    """The largest of 1, 2, 5 x 10^k at or under n"""
    if n <= 0:
        return 0
    k = 10 ** math.floor(math.log10(n))
    return max(m * k for m in (1, 2, 5) if m * k <= n)


class Frame:
    def __init__(self, box, width=900, pad=0.04, max_height=760):
        w, s, e, n = box
        dx, dy = (e - w) or 0.1, (n - s) or 0.1
        w, e, s, n = w - dx * pad, e + dx * pad, s - dy * pad, n + dy * pad
        self.lat0 = (s + n) / 2
        self.k = math.cos(math.radians(self.lat0))
        self.box = (w, s, e, n)
        self.width = width
        self.scale = width / ((e - w) * self.k)
        self.height = round((n - s) * self.scale)
        if self.height > max_height:   # a tall box: fit the height and widen the view to keep the page's width
            self.scale = max_height / (n - s)
            self.height = max_height
            half = width / self.scale / self.k / 2
            mid = (w + e) / 2
            self.box = (mid - half, s, mid + half, n)

    def xy(self, lon, lat):
        w, _s, _e, n = self.box
        return ((lon - w) * self.k * self.scale, (n - lat) * self.scale)

    def path(self, pts, closed=False, step=0.8):
        """An SVG path of (lon, lat) points, dropping a point within `step` px of the last kept"""
        out, last = [], None
        for lon, lat in pts:
            x, y = self.xy(lon, lat)
            if last and abs(x - last[0]) < step and abs(y - last[1]) < step:
                continue
            out.append(f"{x:.1f},{y:.1f}")
            last = (x, y)
        if len(out) < 2:
            return ""
        return "M" + "L".join(out) + ("Z" if closed else "")

    def land(self):
        w, s, e, n = self.box
        parts = []
        shifts = [k for k in (-360, 0, 360) if w < 180 + k and e > -180 + k]   # a Pacific frame may run past 180°
        for (a, b, c, d), ring in land_rings():
            for k in shifts:
                if c + k < w or a + k > e or d < s or b > n:
                    continue
                cut = clip([(x + k, y) for x, y in ring] if k else ring, w, s, e, n)
                p = self.path(cut, closed=True, step=1.2) if len(cut) > 2 else ""
                if p:
                    parts.append(p)
        if not parts:
            return ""
        return f'<path class="land" d="{" ".join(parts)}"/>'

    def marks(self):
        """A north arrow (top right) and a scale bar, kilometres over statute miles (bottom left)"""
        x, y = self.width - 24, 16
        arrow = (f'<g class="north" transform="translate({x},{y})"><path d="M0,0L6,16L0,12L-6,16Z"/>'
                 f'<text x="0" y="30" text-anchor="middle">N</text></g>')
        km_px = self.scale * self.k / 111.32   # px per km, east-west at the frame's middle latitude
        km = nice(self.width * 0.22 / km_px)
        mi = nice(self.width * 0.22 / (km_px * 1.609344))
        bx, by = 14, self.height - 30
        bar = (f'<g class="scale" transform="translate({bx},{by})">'
               f'<rect x="-6" y="-14" width="{max(km * km_px, mi * 1.609344 * km_px) + 70:.0f}" height="34" class="halo"/>'
               f'<path d="M0,0V-5H{km * km_px:.1f}V0"/><text x="{km * km_px + 5:.1f}" y="-1">{km:g} km</text>'
               f'<path d="M0,6V11H{mi * 1.609344 * km_px:.1f}V6"/><text x="{mi * 1.609344 * km_px + 5:.1f}" y="15">{mi:g} mi</text></g>')
        return arrow + bar

    def svg(self, layers, title, desc=""):
        return (f'<figure class="map"><svg viewBox="0 0 {self.width} {self.height}" role="img" aria-label="{title}">'
                f'<title>{title}</title>{f"<desc>{desc}</desc>" if desc else ""}'
                f'<rect class="sea" width="{self.width}" height="{self.height}"/>{self.land()}{"".join(layers)}{self.marks()}'
                f'</svg></figure>')


CSS = """
.map { margin: 14px 0 6px; }
.map svg { display: block; width: 100%; height: auto; border: 1px solid var(--rule); background: var(--page); }
.map .sea { fill: var(--page); }
.map .land { fill: var(--land); stroke: var(--coast); stroke-width: .6; }
.map .front { fill: none; stroke: var(--ink); stroke-width: 2.2; stroke-linejoin: round; stroke-linecap: round; }
.map .front.faint { stroke-width: .7; opacity: .28; }
.map .road { fill: none; stroke: var(--ink-2); stroke-width: 1.4; stroke-linecap: round; }
.map .town { fill: var(--ink-3); }
.map .town-label { fill: var(--ink-3); font: italic 10.5px var(--serif); }
.map .unit { stroke: var(--page); stroke-width: .8; }
.map .unit.allied { fill: var(--c1); }
.map .unit.axis { fill: var(--c2); }
.map .unit-label { font: 9.5px var(--typed); fill: var(--ink-2); }
.map .landing { fill: var(--c1); }
.map .landing.extensive { fill: var(--c2); }
.map .north path { fill: var(--ink); }
.map .north text, .map .scale text { fill: var(--ink); font: 11.5px var(--serif); }
.map .scale path { fill: none; stroke: var(--ink); stroke-width: 1.2; }
.map .scale .halo { fill: var(--page); opacity: .8; }
.map figcaption, .legend { font-size: 16px; color: var(--ink-2); }
.legend span { white-space: nowrap; margin-right: 16px; }
.legend i { display: inline-block; width: 18px; height: 0; border-top: 2.2px solid var(--ink); vertical-align: middle; margin-right: 5px; }
.legend i.dash { border-top-style: dashed; }
.legend b { display: inline-block; width: 9px; height: 9px; border-radius: 50%; vertical-align: middle; margin-right: 5px; }
.legend b.allied { background: var(--c1); } .legend b.axis { background: var(--c2); } .legend b.town { background: var(--ink-3); width: 5px; height: 5px; }
.legend i.road { border-top-color: var(--ink-2); border-top-width: 1.4px; }
.map .track { fill: none; stroke: var(--c1); stroke-width: 1.6; stroke-linejoin: round; }
.map .leg { fill: none; stroke: var(--c1); stroke-width: 1; stroke-dasharray: 4 3; opacity: .7; }
.map .stop { fill: var(--c1); stroke: var(--page); stroke-width: .8; }
.map .stop.assumed { fill: var(--page); stroke: var(--c1); stroke-width: 1.2; }
.map .attack { fill: var(--c2); stroke: var(--page); stroke-width: .8; }
.legend i.track { border-top-color: var(--c1); } .legend i.leg { border-top: 1.4px dashed var(--c1); }
.legend b.attack { background: var(--c2); } .legend b.stop { background: var(--c1); }
.sils { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 18px 26px; margin-top: 12px; }
.sil { margin: 0; }
.sil svg { display: block; width: 100%; height: auto; }
.sil .hull { fill: var(--ink); }
.sil .detail { fill: none; stroke: var(--page); stroke-width: .6; vector-effect: non-scaling-stroke; }
.sil .views { display: flex; gap: 10px; align-items: flex-end; }
.sil .views svg { width: auto; height: 74px; flex: 0 1 auto; max-width: 48%; }
.sil figcaption { font-size: 16.5px; margin-top: 6px; }
.sil figcaption .muted { font-size: 14.5px; }
.patches { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 22px 22px; margin-top: 12px; }
.patch { margin: 0; text-align: center; }
.patch img { height: 120px; width: auto; max-width: 100%; object-fit: contain; }
.patch figcaption { font-size: 16.5px; margin-top: 6px; }
.patch figcaption .muted { font-size: 14px; display: block; }
.days { display: flex; justify-content: space-between; gap: 12px; font-size: 18px; margin: 8px 0; }
"""
