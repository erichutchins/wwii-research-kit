# /// script
# requires-python = ">=3.9"
# dependencies = ["pyyaml"]
# ///
"""Build the 3D models: records/models/<id>.yml (hand-edited measurements, each citing its drawing) -> <id>.glb.

A .glb is one file of glTF 2.0, the open format that three.js, Blender and most 3D programs read. The YAML is in feet,
in the frame of the drawings it was read from; the .glb is in metres with y up and the bow or nose toward +z, as glTF
asks. What turns (a gun, a propeller, a bow plane) is a node of its own, named, with its pivot at its own origin, so a page
can train and elevate it. The fields and every kind of part: records/SCHEMA.md, "3D models".

Usage: uv run tools/build_models.py [id ...]   writes the .glb files that are missing or no longer match their YAML
       uv run tools/build_models.py check      writes nothing; exit 1 if a .glb is missing or out of date (the build check)

The check compares the numbers, not the bytes: another computer's sine may differ in its last digit.
"""
import json
import math
import re
import struct
import sys

import records
from records import RECORDS, rel

DIR = RECORDS / "models"
FT = 0.3048
TAU = 2 * math.pi
GENERATOR = "wwii-research-kit tools/build_models.py"
FIELDS = {"name", "kind", "silhouette", "sources", "drawn_from", "assumed", "note", "origin", "paints", "tables",
          "shapes", "parts"}
# every field a part of any kind may have, so that a misspelt one is an error and not silently ignored
PART_FIELDS = set("""paint mirror repeat sides crease from assumed note at axis r closed y both z thick rows h every line wide across
    rungs_only points smooth step span edge sheer stem stern blunt name over at_z size off train elevate hand fullest square
    hood frame rails height fillet steps under out chord faces x white field""".split())


# ── small mathematics ────────────────────────────────────────────────────────

def lerp(a, b, t):
    return a + (b - a) * t


def add(a, b):
    return (a[0] + b[0], a[1] + b[1], a[2] + b[2])


def sub(a, b):
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


def mul(a, k):
    return (a[0] * k, a[1] * k, a[2] * k)


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def cross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def unit(a):
    n = math.sqrt(dot(a, a))
    return mul(a, 1 / n) if n > 1e-12 else (0.0, 1.0, 0.0)


def linear(tab, x, k=1):
    """A table's column k at x, straight between its rows and held at its ends."""
    if x <= tab[0][0]:
        return tab[0][k]
    for a, b in zip(tab, tab[1:]):
        if x <= b[0]:
            return lerp(a[k], b[k], (x - a[0]) / ((b[0] - a[0]) or 1))
    return tab[-1][k]


def smooth(tab, x, k=1):
    """The same through a monotone cubic: a curve through every row that never overshoots one."""
    n = len(tab)
    if n < 3 or x <= tab[0][0] or x >= tab[-1][0]:
        return linear(tab, x, k)
    i = 0
    while x > tab[i + 1][0]:
        i += 1

    def slope(j):
        return (tab[j + 1][k] - tab[j][k]) / (tab[j + 1][0] - tab[j][0])

    def tangent(j):
        if j == 0:
            return slope(0)
        if j == n - 1:
            return slope(n - 2)
        a, b = slope(j - 1), slope(j)
        return 0.0 if a * b <= 0 else 2 * a * b / (a + b)

    h = tab[i + 1][0] - tab[i][0]
    t = (x - tab[i][0]) / h
    return (tab[i][k] * (1 + 2 * t) * (1 - t) ** 2 + tangent(i) * h * t * (1 - t) ** 2
            + tab[i + 1][k] * t * t * (3 - 2 * t) - tangent(i + 1) * h * t * t * (1 - t))


def triangulate(pts):
    """Ear clipping: a simple outline [(u, v)] as index triples, whichever way it runs."""
    ix = list(range(len(pts)))
    area = sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in ix)
    if area < 0:
        ix.reverse()

    def turn(a, b, c):
        return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])

    out = []
    while len(ix) > 3:
        for n in range(len(ix)):
            i, j, k = ix[n - 1], ix[n], ix[(n + 1) % len(ix)]
            a, b, c = pts[i], pts[j], pts[k]
            if turn(a, b, c) <= 1e-9:
                continue
            if any(turn(a, b, pts[m]) >= -1e-9 and turn(b, c, pts[m]) >= -1e-9 and turn(c, a, pts[m]) >= -1e-9
                   for m in ix if m not in (i, j, k)):
                continue
            out.append((i, j, k))
            ix.pop(n)
            break
        else:                       # nothing but slivers left (points in a line): drop one
            ix.pop(0)
    out.append(tuple(ix))
    return out


# ── a model being built ──────────────────────────────────────────────────────

class Node:
    """A mesh with a place of its own: triangles and lines by paint, in feet, about its own origin."""

    def __init__(self, name, at=(0.0, 0.0, 0.0), train=0.0, elevate=0.0):
        self.name, self.at, self.train, self.elevate = name, at, train, elevate
        self.tris, self.lines, self.children, self.mesh = {}, {}, [], None


class Model:
    def __init__(self, data, path):
        self.data, self.path = data, path
        unknown = set(data) - FIELDS
        if unknown:
            raise SystemExit(f"{rel(path)}: unknown fields {sorted(unknown)}")
        for f in ("name", "kind", "sources", "drawn_from", "paints", "parts"):
            if not data.get(f):
                raise SystemExit(f"{rel(path)}: no {f}")
        self.paints = data["paints"]
        self.tables = data.get("tables", {})
        self.aft = -1 if data["kind"] == "aircraft" else 1
        self.lofts = {}
        self.root = Node(data["name"])
        self.shapes = {}
        self.parts(data["parts"], self.root)

    # heights: a number, or a table's name with a sum after it ("deck", "deck+2.5"), read at that x
    def y(self, v, x):
        if isinstance(v, (int, float)):
            return v
        m = re.fullmatch(r"([a-z]\w*)\s*(?:([+-])\s*([\d.]+))?", str(v))
        if not m or m[1] not in self.tables:
            raise SystemExit(f"{rel(self.path)}: height {v!r} is neither a number nor a table")
        return linear(self.tables[m[1]], x) + (float(m[3]) * (1 if m[2] == "+" else -1) if m[3] else 0)

    def point(self, p):
        return (p[0], self.y(p[1], p[0]), p[2])

    # ---- emitting
    def emit(self, node, tris, paint, crease=38, closed=False):
        """Triangles of one part: wound outward if closed, with normals smooth across gentle bends, sharp across hard ones."""
        tris = [t for t in tris if dot(*(cross(sub(t[1], t[0]), sub(t[2], t[0])),) * 2) > 1e-12]
        if closed and sum(dot(a, cross(b, c)) for a, b, c in tris) < 0:
            tris = [(a, c, b) for a, b, c in tris]
        faces, at = [], {}
        for i, (a, b, c) in enumerate(tris):
            f = cross(sub(b, a), sub(c, a))
            faces.append((f, unit(f)))
            for p in (a, b, c):
                at.setdefault((round(p[0], 3), round(p[1], 3), round(p[2], 3)), []).append(i)
        limit = math.cos(math.radians(crease))
        out = []
        for (_, n), t in zip(faces, tris):
            vs = []
            for p in t:
                s = (0.0, 0.0, 0.0)
                for j in at[(round(p[0], 3), round(p[1], 3), round(p[2], 3))]:
                    if dot(faces[j][1], n) > limit:
                        s = add(s, faces[j][0])
                vs.append((p, unit(s)))
            out.append((vs, n))
        self.paint(node, out, paint)

    def paint(self, node, faces, name):
        p = self.paints.get(name)
        if p is None:
            raise SystemExit(f"{rel(self.path)}: no paint {name!r}")
        if "bands" in p:                 # painted in bands: [[up to, paint], ...] along an axis, cut where they meet
            axis = "xyz".index(p.get("axis", "y"))
            lo = -1e9
            for hi, sub_name in p["bands"]:
                part = [q for f in faces for q in clip(f, axis, lo, hi)]
                if part:
                    self.paint(node, part, sub_name)
                lo = hi
            return
        if "top" in p:                   # surfaces that face the sky take another paint
            up = [f for f in faces if f[1][1] > 0.85]
            faces = [f for f in faces if f[1][1] <= 0.85]
            if up:
                self.paint(node, up, p["top"])
        node.tris.setdefault(name, []).extend(vs for vs, _ in faces)

    # ---- the parts
    def parts(self, parts, node):
        for i, p in enumerate(parts):
            kinds = [k for k in p if hasattr(self, "k_" + k)]
            if len(kinds) != 1:
                raise SystemExit(f"{rel(self.path)}: part {i + 1} {str(p)[:90]} has kinds {kinds}, not one")
            k = kinds[0]
            odd = set(p) - PART_FIELDS - {k}
            if odd:
                raise SystemExit(f"{rel(self.path)}: part {i + 1} {str(p)[:90]} has unknown fields {sorted(odd)}")
            q = {f: v for f, v in p.items() if f not in ("from", "assumed", "note", "repeat", "mirror")}
            sides = (1, -1) if p.get("mirror") else (1,)
            n, step = p.get("repeat", [1, [0, 0, 0]])
            for r in range(n):
                shift = mul(step, r)
                for side in sides:
                    try:
                        getattr(self, "k_" + k)(node, q[k],
                                                {f: v for f, v in q.items() if f != k}, shift, side)
                    except (TypeError, ValueError, IndexError, KeyError) as e:
                        raise SystemExit(f"{rel(self.path)}: part {i + 1} {str(p)[:90]}: {type(e).__name__} {e}") from e

    def put(self, node, tris, o, shift, side, closed=True, crease=38):
        tris = [tuple((p[0] + shift[0], p[1] + shift[1], (p[2] + shift[2]) * side) for p in t) for t in tris]
        if self.aft < 0:                # an aircraft's x runs aft from the nose, as its drawings' does; the .glb's runs ahead
            tris = [tuple((-x, y, z) for x, y, z in t) for t in tris]
        if side * self.aft < 0:
            tris = [(a, c, b) for a, b, c in tris]
        self.emit(node, tris, o["paint"], o.get("crease", crease), closed)

    def k_box(self, node, v, o, shift, side):
        """[x0, x1, y0, y1, z0, z1]"""
        x0, x1, y0, y1, z0, z1 = v
        x = (x0 + x1) / 2
        y0, y1 = self.y(y0, x), self.y(y1, x)
        c = [(a, b, d) for a in (x0, x1) for b in (y0, y1) for d in (z0, z1)]
        q = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
        self.put(node, [t for a, b, d, e in q for t in ((c[a], c[b], c[d]), (c[a], c[d], c[e]))], o, shift, side)

    def k_rod(self, node, v, o, shift, side):
        """[from, to, radius, radius at `to`]: a cylinder or a cone, closed at both ends"""
        a, b, r0 = self.point(v[0]), self.point(v[1]), v[2]
        r1 = v[3] if len(v) > 3 else r0
        n = o.get("sides") or (5 if max(r0, r1) < .12 else 8 if max(r0, r1) < .3 else 12 if max(r0, r1) < 1 else 28)
        self.put(node, turned([(0, 0), (r0, 0), (r1, 1), (0, 1)], a, sub(b, a), n), o, shift, side)

    def k_lathe(self, node, v, o, shift, side):
        """[[radius, distance along the axis], ...] about `at`, along `axis` (x, y, z or a direction)"""
        d = {"x": (1, 0, 0), "y": (0, 1, 0), "z": (0, 0, 1)}.get(str(o.get("axis", "y"))) or unit(o["axis"])
        self.put(node, turned(v, self.point(o.get("at", [0, 0, 0])), d, o.get("sides", 24)), o, shift, side,
                 closed=v[0][0] == 0 and v[-1][0] == 0)

    def k_tube(self, node, v, o, shift, side):
        """a pipe of radius r through points; closed: true joins its ends"""
        pts, r, n, loop = [self.point(p) for p in v], o["r"], o.get("sides", 6), o.get("closed", False)
        rings, m = [], len(pts)
        for i, p in enumerate(pts):
            d = unit(sub(pts[(i + 1) % m] if loop or i < m - 1 else p, pts[i - 1] if loop or i else p))
            u = unit(cross(d, (0, 1, 0) if abs(d[1]) < .9 else (1, 0, 0)))
            w = cross(d, u)
            rings.append([add(p, add(mul(u, r * math.cos(TAU * k / n)), mul(w, r * math.sin(TAU * k / n))))
                          for k in range(n)])
        t = skin(rings + ([rings[0]] if loop else []), True)
        self.put(node, t if loop else t + fan(rings[0]) + fan(rings[-1][::-1]), o, shift, side)

    def outline(self, v, o):
        """[[x, z], ...] seen from above; both: true mirrors one side of it to make the whole"""
        return list(v) + [[x, -z] for x, z in reversed(v) if abs(z) > 1e-6] if o.get("both") else list(v)

    def k_block(self, node, v, o, shift, side):
        """an outline seen from above, stood up between two heights y: [bottom, top]"""
        p, (y0, y1) = self.outline(v, o), o["y"]
        lo, hi = [(x, self.y(y0, x), z) for x, z in p], [(x, self.y(y1, x), z) for x, z in p]
        self.put(node, prism(lo, hi, triangulate(p)), o, shift, side)

    def k_side(self, node, v, o, shift, side):
        """an outline seen from the side, [[x, y], ...], between z: [near, far]; far may be a list, one for each point"""
        z0, z1 = o["z"]
        p = [(x, self.y(y, x)) for x, y in v]
        near, far = (z if isinstance(z, list) else [z] * len(p) for z in (z0, z1))
        self.put(node, prism([(x, y, z) for (x, y), z in zip(p, near)], [(x, y, z) for (x, y), z in zip(p, far)],
                             triangulate(p)), o, shift, side)

    def k_wall(self, node, v, o, shift, side):
        """a plated edge along a path seen from above, y: [bottom, top]: a bulwark or a gun shield"""
        p, (y0, y1), t = self.outline(v, o), o["y"], o.get("thick", .22)
        loop = o.get("closed", False)
        cx, cz, m = sum(a[0] for a in p) / len(p), sum(a[1] for a in p) / len(p), len(p)
        rings = []
        for i, (x, z) in enumerate(p):
            a, b = p[i - 1] if loop or i else p[0], p[(i + 1) % m] if loop or i < m - 1 else p[-1]
            nx, nz = b[1] - a[1], a[0] - b[0]
            h = math.hypot(nx, nz) or 1
            s = t / h * (-1 if nx * (cx - x) + nz * (cz - z) < 0 else 1)
            lo, hi, q = self.y(y0, x), self.y(y1, x), (x + nx * s, z + nz * s)
            rings.append([(x, lo, z), (x, hi, z), (q[0], hi, q[1]), (q[0], lo, q[1])])
        t = skin(rings + ([rings[0]] if loop else []), True)
        self.put(node, t if loop else t + fan(rings[0]) + fan(rings[-1][::-1]), o, shift, side)

    def k_oval(self, node, v, o, shift, side):
        """[radius along x, radius across z] rings up a raked oval casing: a stack. rows: [[x, y, scale, tilt], ...]"""
        a, b = v
        n = o.get("sides", 40)
        rings = [[(x + a * k * math.cos(TAU * i / n), y + tilt * a * k * math.cos(TAU * i / n), b * k * math.sin(TAU * i / n))
                  for i in range(n)] for x, y, k, tilt in o["rows"]]
        self.put(node, skin(rings, True) + fan(rings[0]) + fan(rings[-1][::-1]), o, shift, side)

    def k_wire(self, node, v, o, shift, side):
        """a line through points, drawn as a line: a stay, an aerial, a lifeline"""
        pts = [add(self.point(p), shift) for p in v]
        pts = [(x * self.aft, y, z) for x, y, z in pts]
        node.lines.setdefault(o["paint"], []).extend(
            ((a[0], a[1], a[2] * side), (b[0], b[1], b[2] * side)) for a, b in zip(pts, pts[1:]))

    def k_rail(self, node, v, o, shift, side):
        """posts and lines along a path seen from above, standing at y: h the lines' heights, every the posts' spacing"""
        pts = self.outline(v, o)
        pts = pts + [pts[0]] if o.get("closed") else pts
        hs, y, every = o.get("h", [1.5, 3.1]), o["y"], o.get("every", 6)
        posts = []
        for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
            n = max(1, round(math.hypot(x1 - x0, z1 - z0) / every))
            posts += [(lerp(x0, x1, k / n), lerp(z0, z1, k / n)) for k in range(n)]
        posts.append(tuple(pts[-1]))
        for x, z in posts:
            b = self.y(y, x)
            self.k_rod(node, [[x, b, z], [x, b + max(hs), z], .07], {"paint": o["paint"], "sides": 4}, shift, side)
        for h in hs:
            self.k_wire(node, [[x, self.y(y, x) + h, z] for x, z in posts], {"paint": o.get("line", o["paint"])}, shift, side)

    def k_ladder(self, node, v, o, shift, side):
        """[foot, top]: two rails `wide` apart along `across` (x or z), and rungs `every` so far"""
        a, b, w = self.point(v[0]), self.point(v[1]), o.get("wide", 1.3) / 2
        d = (w, 0, 0) if o.get("across", "x") == "x" else (0, 0, w)
        if not o.get("rungs_only"):
            for s in (d, mul(d, -1)):
                self.k_rod(node, [add(a, s), add(b, s), .07], {"paint": o["paint"]}, shift, side)
        n = max(1, round(math.sqrt(dot(sub(b, a), sub(b, a))) / o.get("every", 1.2)))
        for k in range(1, n):
            p = add(a, mul(sub(b, a), k / n))
            self.k_rod(node, [add(p, d), sub(p, d), .05], {"paint": o["paint"], "sides": 4}, shift, side)

    def k_loft(self, node, v, o, shift, side):
        """a hull: sections [{x, at: [[half breadth, y], ...]}] from the keel up, both sides of it. See SCHEMA.md."""
        n = o.get("points")
        secs = [(s["x"], resample(s["at"], n) if n else [tuple(p) for p in s["at"]]) for s in v]
        m = len(secs[0][1])
        if any(len(s[1]) != m for s in secs):
            raise ValueError("sections differ in their number of points; give `points` to resample them")
        edge, sheer = self.tables.get(o.get("edge")), self.tables.get(o.get("sheer"))
        if edge:                        # shapes only: the plan gives each breadth
            secs = [(x, [(h / p[-1][0], y) for h, y in p]) for x, p in secs]
        read = smooth if o.get("smooth") else linear
        col = [[(x, p[j][0], p[j][1]) for x, p in secs] for j in range(m)]
        x0, x1 = o.get("span", [secs[0][0], secs[-1][0]])
        step = o.get("step", 2)
        xs = sorted({round(x0 + step * i, 3) for i in range(int((x1 - x0) / step) + 1)} | {x1}
                    | {x for x, _ in secs if x0 < x < x1})
        rows = []
        for x in xs:
            row = [(x, read(c, x, 1), read(c, x, 2)) for c in col]
            if edge:
                w = linear(edge, x)
                row = [(x, h * w, y) for _, h, y in row]
            if sheer:                   # and the sheer its height, taken up mostly near the deck
                up = linear(sheer, x) - row[-1][2]
                row = [(a, h, y + up * (j / (m - 1)) ** 2) for j, (a, h, y) in enumerate(row)]
            rows.append(row)
        for end in ("stern", "stem"):   # run in to a line on the centre: the stem, or a rounded stern
            if end not in o:
                continue
            line, last = sorted(o[end]), rows[-1 if end == "stem" else 0]
            ends = []
            for t in (.2, .4, .6, .8, .93, 1):
                k = math.sqrt(1 - t * t) if o.get("blunt") else 1 - t
                ends.append([(lerp(a, linear(line, y), t), h * k, y) for a, h, y in last])
            rows = rows + ends if end == "stem" else ends[::-1] + rows
        if o.get("name"):
            self.lofts[o["name"]] = rows
        full = [[(x, y, h) for x, h, y in r] + [(x, y, -h) for x, h, y in reversed(r)] for r in rows]
        self.put(node, skin(full, True) + fan(full[0]) + fan(full[-1][::-1]), o, shift, side)

    def side_at(self, name, x, y):
        """a hull's half breadth at x and y, to lay a port or a number on its side"""
        rows = self.lofts[name]
        i = min(range(len(rows)), key=lambda k: abs(rows[k][-1][0] - x))
        i = min(max(i, 1), len(rows) - 2)
        a, b = (rows[i - 1], rows[i]) if rows[i][-1][0] >= x else (rows[i], rows[i + 1])

        def half(r):
            best = 0.0
            for p, q in zip(r, r[1:]):
                if min(p[2], q[2]) <= y <= max(p[2], q[2]):
                    best = max(best, lerp(p[1], q[1], (y - p[2]) / ((q[2] - p[2]) or 1)))
            return best
        xa, xb = a[-1][0], b[-1][0]
        return lerp(half(a), half(b), min(1, max(0, (x - xa) / ((xb - xa) or 1))))

    def k_ports(self, node, v, o, shift, side):
        """[first x, last x, how many] openings laid on a loft's side (over) or a flat one (at_z) at height y, `size` [long, high], round-ended"""
        x0, x1, n = v
        w, h = o["size"]
        r, off = min(w, h) / 2, o.get("off", .05)
        ring = []
        for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (r - w / 2, h / 2 - r, 90), (r - w / 2, r - h / 2, 180), (w / 2 - r, r - h / 2, 270)):
            ring += [(cx + r * math.cos(math.radians(a0 + 30 * k)), cy + r * math.sin(math.radians(a0 + 30 * k))) for k in range(4)]

        def out(x, y):
            return o["at_z"] if "at_z" in o else self.side_at(o["over"], x, y) + off
        tris = []
        for i in range(n):
            x = lerp(x0, x1, i / (n - 1)) if n > 1 else x0
            y = self.y(o["y"], x) if not isinstance(o["y"], list) else linear(o["y"], x)
            q = [(x + a, y + b, out(x + a, y + b)) for a, b in ring]
            c = (x, y, out(x, y))
            tris += [(c, q[k], q[(k + 1) % len(q)]) for k in range(len(q))]
        self.put(node, tris, o, shift, side, closed=False, crease=60)

    def k_figures(self, node, v, o, shift, side):
        """a number painted on a loft's side: [text, x of its middle, y of its middle, height]. It reads forward to starboard."""
        text, x, y, high = v
        cell, th = high * .62, high * .17
        tris = []
        for i, ch in enumerate(text):
            for x0, y0, x1, y1 in SEGMENTS[ch]:
                ox = x + ((i - (len(text) - 1) / 2) * cell * 1.35) * side
                w = cell - th
                a, b = (min(x0, x1) - .5) * w - th / 2, (max(x0, x1) - .5) * w + th / 2
                c, d = (min(y0, y1) - .5) * (high - th) - th / 2, (max(y0, y1) - .5) * (high - th) + th / 2
                g = [(ox + u * side, y + s) for u, s in ((a, c), (b, c), (b, d), (a, d))]
                n = max(1, round((d - c) / .8))
                for k in range(n):
                    q = [(p[0], lerp(g[0][1], g[2][1], (k + e) / n)) for p, e in zip(g, (0, 0, 1, 1))]
                    p3 = [(px, py, self.side_at(o["over"], px, py) + .1) for px, py in q]
                    tris += [(p3[0], p3[1], p3[2]), (p3[0], p3[2], p3[3])]
        self.put(node, tris, o, shift, side, closed=False)

    def k_blades(self, node, v, o, shift, side):
        """a propeller's blades about the x axis: [how many, tip radius, root radius, widest chord, pitch]; hand: -1 turns the other way"""
        n, tip, root, wide, pitch = v
        hand = o.get("hand", 1) * side
        for b in range(n):
            a, rings = TAU * b / n, []
            for i in range(13):
                u = i / 12
                r = lerp(root, tip, u)
                c = wide * (max(0, 1 - ((u - o.get("fullest", .6)) / (.6 if u < o.get("fullest", .6) else 1.02 - o.get("fullest", .6))) ** 2) ** .5 * .75 + .25 * (u < 1))
                t, twist = max(.02, .09 * wide * (1 - u)), math.atan2(pitch, TAU * r)
                ring = []
                for f, h in ((-.5, 0), (-.2, .5), (.2, .5), (.5, 0), (.2, -.5), (-.2, -.5)):
                    along, thick = f * c, h * t
                    x = along * math.sin(twist) + thick * math.cos(twist)
                    q = (along * math.cos(twist) - thick * math.sin(twist)) * hand
                    ring.append((x, r * math.cos(a) - q * math.sin(a), r * math.sin(a) + q * math.cos(a)))
                rings.append(ring)
            blade = skin(rings, True) + fan(rings[0]) + fan(rings[-1][::-1])
            self.put(node, blade, o, shift, 1)

    def k_place(self, node, v, o, shift, side):
        """one of `shapes` stood at a point: a node of its own. train: degrees to starboard of ahead; elevate: degrees up"""
        shape = self.data.get("shapes", {}).get(v)
        if shape is None:
            raise ValueError(f"no shape {v!r}")
        names = o.get("name", v)
        name = names if isinstance(names, str) else names[0 if side > 0 else 1]
        at = add(self.point(o["at"]), shift)
        n = Node(name, (at[0] * self.aft, at[1], at[2] * side), o.get("train", 0) * side)
        self.fill(n, v, shape, o.get("elevate", 0))
        node.children.append(n)

    def fill(self, n, key, shape, elevate=0.0):
        """a shape's own mesh, built once however often it is placed, and the parts that move on it"""
        if key not in self.shapes:
            t = Node(key)
            self.parts(shape.get("parts", []), t)
            self.shapes[key] = t
        n.mesh = self.shapes[key]
        for name, c in shape.get("moving", {}).items():
            child = Node(f"{n.name}, {name}", (c["at"][0] * self.aft, *c["at"][1:]), elevate=elevate if c.get("elevates") else 0)
            self.fill(child, f"{key}/{name}", c)
            n.children.append(child)

    # ---- aircraft
    def k_fuselage(self, node, v, o, shift, side):
        """a body: rows [x from the nose, half breadth, bottom, top, height of the widest line], its cockpit sunk in it"""
        hood, sq = o.get("hood"), o.get("square", 2.15)
        self.body, self.sq = v, sq

        def at(x, a):
            w, b, t, c = (smooth(v, x, k) for k in (1, 2, 3, 4))
            s, d = math.cos(a), math.sin(a)
            return (w * math.copysign(abs(s) ** (2 / sq), s), c + (t - c if d > 0 else c - b) * math.copysign(abs(d) ** (2 / sq), d))
        self.skin_at = at
        nose, end = v[0][0], v[-1][0]
        xs, x = [r[0] for r in v], nose
        while x < end:
            xs.append(round(x, 3))
            x += .2 if x < nose + 1 else .5
        well = hood["well"] if hood else [1, 0]
        xs = sorted(set(xs + ([well[0], well[0] + .001, well[1], well[1] + .001] if hood else [])))
        outer, inner = 30, 9

        def lip(x):
            half = smooth(v, x, 1)
            return math.acos(min(1, (min(smooth(hood["width"], x) - .06, half * .92) / half) ** (sq / 2))) if hood else 0
        self.lip = lip
        rows, sunk = [], []
        for x in xs:
            a0, r = lip(x), []
            r += [at(x, a0 - (math.pi + 2 * a0) * j / outer) for j in range(outer + 1)]
            w, z = at(x, a0)
            inside = well[0] < x <= well[1]
            for j in range(1, inner):
                if inside:
                    y = -w * .97 if j < 2 else w * .97 if j > inner - 2 else -w * .9 + 1.8 * w * (j - 2) / (inner - 4)
                    r.append((y, z - .06 if j in (1, inner - 1) else hood["floor"]))
                else:
                    r.append(at(x, math.pi - a0 - (math.pi - 2 * a0) * j / inner))
            rows.append([(x, q, p) for p, q in r])
            sunk.append(inside)
        quads = {"skin": [], "in": []}
        m = len(rows[0])
        for i in range(len(rows) - 1):
            for j in range(m):
                k = (j + 1) % m
                q = [(rows[i][j], rows[i + 1][j], rows[i][k]), (rows[i][k], rows[i + 1][j], rows[i + 1][k])]
                quads["in" if (sunk[i] or sunk[i + 1]) and j >= outer else "skin"] += q
        if sum(dot(a, cross(b, c)) for a, b, c in quads["skin"] + quads["in"]) < 0:
            quads = {k: [(a, c, b) for a, b, c in q] for k, q in quads.items()}
        self.put(node, quads["skin"], o, shift, side, closed=False, crease=32)
        if quads["in"]:
            self.put(node, quads["in"], {**o, "paint": hood["inside"]}, shift, side, closed=False, crease=32)
        self.hood = hood

    def surface(self, o):
        """a wing's or tail's two faces as functions of the distance out and the fraction of the chord"""
        plan, tip = o["plan"], o["plan"][-1][0]
        lie = o["height"]

        def height(y):
            return smooth(lie, y) if isinstance(lie, list) else lie

        def at(y, f, up):
            le, te = smooth(plan, y, 1), smooth(plan, y, 2)
            t = lerp(o["thick"][0], o["thick"][1], y / tip) * min(1, ((te - le) / 4.6) ** .9)
            h = smooth(SECTION, f) * t / 2
            root = 0.0
            if "fillet" in o:           # faired into the body at the root
                root = max(0.0, 1 - max(0.0, y - o["fillet"]) / 1.05) ** 2
                te += root * 1.3
            swell = root * .75 * math.sin(math.pi * min(1, f * .92 + .08)) ** .7 if up and root else 0
            return le + f * (te - le), height(y) + (h * 1.12 + swell if up else -h * .8)
        return at, tip

    def k_wing(self, node, v, o, shift, side):
        """a lifting surface by its plan: rows [out from the centre, leading edge, trailing edge]; both sides at once"""
        o = {**o, "plan": v}
        at, tip = self.surface(o)
        if o.get("name"):
            self.lofts[o["name"]] = (at, tip, o)
        n = o.get("steps", 30)
        ys = [tip * (u / .72 * .84 if u < .72 else .84 + .16 * (1 - (1 - (u - .72) / .28) ** 2.2)) for u in (i / n for i in range(n + 1))]
        fr = [f for f, _ in SECTION]
        for s in (1, -1):
            top, low = ([[(*at(y, f, up), s * y) for f in fr] for y in ys] for up in (True, False))
            t, b = skin(top, False), skin(low, False)
            if sum(cross(sub(q, p), sub(r, p))[1] for p, q, r in t) < 0:
                t = [(p, r, q) for p, q, r in t]
            if sum(cross(sub(q, p), sub(r, p))[1] for p, q, r in b) > 0:
                b = [(p, r, q) for p, q, r in b]
            self.put(node, t, o, shift, 1, closed=False, crease=50)
            self.put(node, b, {**o, "paint": o.get("under", o["paint"])}, shift, 1, closed=False, crease=50)

    def k_fin(self, node, v, o, shift, side):
        """an upright surface from its outline seen from the side, [[x, y], ...] from the front edge over the top and down"""
        ymax = max(p[1] for p in v)
        peak = next(i for i, p in enumerate(v) if p[1] == ymax)
        front, back = [(y, x) for x, y in v[:peak + 1]], [(y, x) for x, y in reversed(v[peak:])]
        base, rings = v[0][1], []
        for i in range(21):
            u = i / 20
            y = base - .5 + (ymax - base + .5) * (1 - (1 - u) ** 1.7)
            a, b = smooth(front, max(y, front[0][0])) - (.35 if y < base else 0), smooth(back, max(y, back[0][0]))
            t = o.get("thick", .5) * (1 - .55 * u) * min(1, max(0, (b - a) / 2.6))
            rings.append([(a + f * (b - a), y, h * t / 2) for f, h in SECTION] + [(a + f * (b - a), y, -h * t / 2) for f, h in SECTION[-2:0:-1]])
        self.put(node, skin(rings, True) + fan(rings[0]) + fan(rings[-1][::-1]), o, shift, side, crease=50)

    def hood_at(self, x, d, off=0.0):
        h = self.hood
        a = math.radians(d)
        w = min(smooth(h["width"], x), smooth(self.body, x, 1) * .93) + off
        top = smooth(h["top"], x)
        base = min(self.skin_at(x, self.lip(x))[1] - .06, top - .02)
        return (x, base + (top + off - base) * abs(math.sin(a)) ** .8, w * math.copysign(abs(math.cos(a)) ** .8, math.cos(a)))

    def k_canopy(self, node, v, o, shift, side):
        """the glass over the cockpit the fuselage's `hood` describes, and its frames: hoops at x, rails at an angle"""
        a, b = self.hood["width"][0][0], self.hood["width"][-1][0]
        glass = [[self.hood_at(lerp(a, b, i / 40), j * 7.5) for j in range(25)] for i in range(41)]
        self.put(node, skin(glass, False), {"paint": o["paint"]}, shift, side, closed=False, crease=60)
        frame = {"paint": o["frame"]}

        def strip(rows):
            self.put(node, skin(rows, False), frame, shift, side, closed=False)
        for x in v:
            strip([[self.hood_at(x + q, j * 7.5, f) for j in range(25)] for q, f in ((-.055, 0), (-.055, .035), (.055, .035), (.055, 0))])
        for d, x0, x1 in o.get("rails", []):
            strip([[self.hood_at(lerp(x0, x1, i / 20), d + q, f) for i in range(21)] for q, f in ((-2, 0), (-2, .035), (2, .035), (2, 0))])

    def k_hinge(self, node, v, o, shift, side):
        """a hinge line or gap laid on a wing: [out from, out to, fraction of the chord, the same at the far end]"""
        at, _, _ = self.lofts[o["over"]]
        y0, y1, f0, f1 = v
        for s in (1, -1):
            for up in (True, False):
                off, w = (.02 if up else -.02), .03
                rows = []
                for i in range(13):
                    y, f = lerp(y0, y1, i / 12), lerp(f0, f1, i / 12)
                    dy, df = (0, w / 6) if y0 != y1 else (w, 0)
                    p, q = at(y, f, up), at(y + dy, min(1, f + df), up)
                    rows.append([(p[0], p[1] + off, s * y), (q[0], q[1] + off, s * (y + dy))])
                self.put(node, skin(rows, False), o, shift, 1, closed=False)

    def k_marking(self, node, v, o, shift, side):
        """a national marking laid to a surface: v names it (hinomaru, star-and-bar), r its radius. On a wing: out, chord
        (fraction), faces [upper left, upper right, lower left, lower right]; on the body: x, y"""
        r = o["r"]
        for layer, (paint, shape) in enumerate(MARKS[v]):
            flat = fine(shape, .22)
            off = .03 + .012 * layer
            if o["over"] == "body":
                for s in (1, -1):
                    def lay(p, s=s):
                        x, y = o["x"] - p[0] * r * s, o["y"] + p[1] * r
                        a = self.at_height(x, y)
                        return (x, y, s * (a + off))
                    self.put(node, [tuple(lay(p) for p in t) for t in flat], {"paint": o[paint]}, shift, 1, closed=False, crease=70)
                continue
            at, _, w = self.lofts[o["over"]]
            for face in o["faces"]:
                up, s = face.startswith("upper"), 1 if face.endswith("right") else -1
                y0 = o["out"]
                xc = lerp(smooth(w["plan"], y0, 1), smooth(w["plan"], y0, 2), o["chord"])

                def lay(p, s=s, up=up):
                    y, x = y0 + p[0] * r, xc - p[1] * r
                    le, te = smooth(w["plan"], y, 1), smooth(w["plan"], y, 2)
                    return (x, at(y, min(.99, max(.01, (x - le) / (te - le))), up)[1] + (off if up else -off), s * y)
                self.put(node, [tuple(lay(p) for p in t) for t in flat], {"paint": o[paint]}, shift, 1, closed=False, crease=70)

    def at_height(self, x, y):
        """the body's half breadth at x and y"""
        w, b, t, c = (smooth(self.body, x, k) for k in (1, 2, 3, 4))
        u = min(1.0, abs(y - c) / ((t - c) if y > c else (c - b)))
        return w * (1 - u ** self.sq) ** (1 / self.sq)


# a low-drag section, thickest at three tenths of the chord: [fraction of the chord, half thickness]
SECTION = [[0, 0], [.008, .2], [.03, .42], [.08, .68], [.17, .9], [.3, 1], [.46, .9], [.62, .68], [.78, .4], [.9, .17], [1, .02]]
# strokes of the figures, on a cell one wide and one high
SEGMENTS = {
    "0": [(0, 0, 0, 1), (1, 0, 1, 1), (0, 0, 1, 0), (0, 1, 1, 1)], "1": [(.5, 0, .5, 1)],
    "2": [(0, 1, 1, 1), (1, .5, 1, 1), (0, .5, 1, .5), (0, 0, 0, .5), (0, 0, 1, 0)],
    "3": [(0, 1, 1, 1), (1, 0, 1, 1), (0, .5, 1, .5), (0, 0, 1, 0)], "4": [(0, .5, 0, 1), (0, .5, 1, .5), (1, 0, 1, 1)],
    "5": [(0, 1, 1, 1), (0, .5, 0, 1), (0, .5, 1, .5), (1, 0, 1, .5), (0, 0, 1, 0)],
    "6": [(0, 1, 1, 1), (0, 0, 0, 1), (0, .5, 1, .5), (1, 0, 1, .5), (0, 0, 1, 0)], "7": [(0, 1, 1, 1), (1, 0, 1, 1)],
    "8": [(0, 0, 0, 1), (1, 0, 1, 1), (0, 0, 1, 0), (0, 1, 1, 1), (0, .5, 1, .5)],
    "9": [(0, .5, 0, 1), (1, 0, 1, 1), (0, .5, 1, .5), (0, 1, 1, 1), (0, 0, 1, 0)]}


def disc(r, n=36):
    return [(r * math.cos(TAU * i / n), r * math.sin(TAU * i / n)) for i in range(n)]


# national markings, a radius of one, each layer over the last: which of the part's paints, and its outline
MARKS = {
    "hinomaru": [("edge", disc(1.0)), ("field", disc(.92))],
    # the form of September 1943: the white bars, the blue disc over them, the white star
    "star-and-bar": [("white", [(-2, -.25), (2, -.25), (2, .25), (-2, .25)]), ("field", disc(1.0)),
                     ("white", [((.95 if i % 2 == 0 else .363) * math.sin(TAU * i / 10), (.95 if i % 2 == 0 else .363) * math.cos(TAU * i / 10))
                                for i in range(10)])]}


def fine(outline, size):
    """an outline as triangles no longer than `size`, so that it can be bent to a surface"""
    out, todo = [], [tuple(outline[i] for i in t) for t in triangulate(outline)]
    while todo:
        a, b, c = todo.pop()
        e = [math.dist(a, b), math.dist(b, c), math.dist(c, a)]
        k = e.index(max(e))
        if e[k] <= size:
            out.append((a, b, c))
            continue
        a, b, c = ((a, b, c), (b, c, a), (c, a, b))[k]
        m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        todo += [(a, m, c), (m, b, c)]
    return [(*map(lambda p: p, t),) for t in out]


def resample(pts, n):
    """n points evenly along a section"""
    d = [0.0]
    for a, b in zip(pts, pts[1:]):
        d.append(d[-1] + math.dist(a, b))
    tab = [(s, p[0], p[1]) for s, p in zip(d, pts)]
    return [(linear(tab, d[-1] * i / (n - 1), 1), linear(tab, d[-1] * i / (n - 1), 2)) for i in range(n)]


def skin(rings, close):
    """triangles between rings of points, each ring joined to the next; close joins each ring's last point to its first"""
    out = []
    for a, b in zip(rings, rings[1:]):
        m = len(a)
        for j in range(m if close else m - 1):
            k = (j + 1) % m
            out += [(a[j], b[j], a[k]), (a[k], b[j], b[k])]
    return out


def fan(ring):
    return [(ring[0], ring[i], ring[i + 1]) for i in range(1, len(ring) - 1)]


def turned(profile, at, d, n):
    """a profile [(radius, distance along d)] turned about the axis through `at`"""
    u = unit(cross(unit(d), (0, 1, 0) if abs(unit(d)[1]) < .9 else (1, 0, 0)))
    w = unit(cross(d, u))
    rings = [[add(add(at, mul(d, s)), add(mul(u, r * math.cos(TAU * k / n)), mul(w, r * math.sin(TAU * k / n)))) for k in range(n)]
             for r, s in profile]
    return skin(rings, True)


def prism(lo, hi, tri):
    m = len(lo)
    out = [(lo[a], lo[b], lo[c]) for a, b, c in tri] + [(hi[a], hi[c], hi[b]) for a, b, c in tri]
    # the walls wound to agree with the ends, whichever way the outline runs
    edges = {(t[i], t[(i + 1) % 3]) for t in tri for i in range(3)}
    fwd = (0, 1) in edges
    for i in range(m):
        k = (i + 1) % m
        q = [(lo[i], hi[k], lo[k]), (lo[i], hi[i], hi[k])]
        out += q if fwd else [(a, c, b) for a, b, c in q]
    return out


def clip(face, axis, lo, hi):
    """a face (its three vertices with their normals, and its own normal) cut to a slab"""
    vs, n = face
    for limit, sign in ((lo, 1), (hi, -1)):
        out = []
        for i, (p, m) in enumerate(vs):
            q, k = vs[(i + 1) % len(vs)]
            a, b = (p[axis] - limit) * sign, (q[axis] - limit) * sign
            if a >= 0:
                out.append((p, m))
            if (a >= 0) != (b >= 0):
                t = a / (a - b)
                out.append((add(p, mul(sub(q, p), t)), unit(add(m, mul(sub(k, m), t)))))
        vs = out
        if len(vs) < 3:
            return []
    return [([vs[0], vs[i], vs[i + 1]], n) for i in range(1, len(vs) - 1)]


# ── writing glTF ─────────────────────────────────────────────────────────────

def colour(h):
    """#rrggbb, as a screen shows it, to the linear light glTF keeps"""
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [round(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4, 5) for v in c]


def turn(p):
    """x forward, y up, z to starboard, in feet -> glTF's z forward, y up, x to port, in metres"""
    return (-p[2] * FT, p[1] * FT, p[0] * FT)


class Glb:
    def __init__(self, model):
        self.m, self.bin, self.views, self.accessors = model, bytearray(), [], []
        self.meshes, self.nodes, self.mats, self.known = [], [], [], {}
        self.counts = [0, 0]
        ox, oy = model.data.get("origin", [0, 0])
        # a shift of the whole, so that the root node itself stands at zero
        top = self.node(model.root, shift=(-ox * model.aft, -oy, 0.0))
        d = model.data
        extras = {"made_from": f"models/{model.path.name}", "drawn_from": d["drawn_from"], "sources": d["sources"],
                  "assumed": d.get("assumed", [])}
        self.json = {"asset": {"version": "2.0", "generator": GENERATOR, "copyright": "CC BY 4.0, WWII unit records", "extras": extras},
                     "scene": 0, "scenes": [{"name": d["name"], "nodes": [top]}], "nodes": self.nodes, "meshes": self.meshes,
                     "materials": self.mats, "accessors": self.accessors, "bufferViews": self.views,
                     "buffers": []}

    def material(self, name):
        if name not in [m["name"] for m in self.mats]:
            p = self.m.paints[name]
            m = {"name": name, "doubleSided": True, "pbrMetallicRoughness": {
                "baseColorFactor": [*colour(p["color"]), p.get("alpha", 1)], "metallicFactor": p.get("metal", 0),
                "roughnessFactor": p.get("rough", .6)}}
            if p.get("alpha", 1) < 1:
                m["alphaMode"] = "BLEND"
            self.mats.append(m)
        return next(i for i, m in enumerate(self.mats) if m["name"] == name)

    def view(self, data, target):
        self.bin += b"\0" * (-len(self.bin) % 4)
        self.views.append({"buffer": 0, "byteOffset": len(self.bin), "byteLength": len(data), "target": target})
        self.bin += data
        return len(self.views) - 1

    def vectors(self, vs, bounds):
        a = {"bufferView": self.view(b"".join(struct.pack("<3f", *v) for v in vs), 34962), "componentType": 5126,
             "count": len(vs), "type": "VEC3"}
        if bounds:
            f = [struct.unpack("<3f", struct.pack("<3f", *v)) for v in vs]
            a["min"], a["max"] = [min(v[k] for v in f) for k in range(3)], [max(v[k] for v in f) for k in range(3)]
        self.accessors.append(a)
        return len(self.accessors) - 1

    def index(self, ix):
        wide = max(ix) > 65534
        self.accessors.append({"bufferView": self.view(struct.pack(f"<{len(ix)}{'I' if wide else 'H'}", *ix), 34963),
                               "componentType": 5125 if wide else 5123, "count": len(ix), "type": "SCALAR"})
        return len(self.accessors) - 1

    def mesh(self, node, shift):
        if id(node) in self.known:
            return self.known[id(node)]
        prims = []
        for paint, tris in node.tris.items():
            seen, pos, nor, ix = {}, [], [], []
            for vs in tris:
                for p, n in vs:
                    p, n = turn(add(p, shift)), (-n[2], n[1], n[0])
                    k = tuple(round(c, 4) + 0.0 for c in p) + tuple(round(c, 2) + 0.0 for c in n)
                    if k not in seen:
                        seen[k] = len(pos)
                        pos.append(k[:3])
                        nor.append(unit(k[3:]))
                    ix.append(seen[k])
            self.counts[0] += len(tris)
            prims.append({"attributes": {"POSITION": self.vectors(pos, True), "NORMAL": self.vectors(nor, False)},
                          "indices": self.index(ix), "material": self.material(paint)})
        for paint, lines in node.lines.items():
            pts = [tuple(round(c, 4) + 0.0 for c in turn(add(p, shift))) for ab in lines for p in ab]
            prims.append({"attributes": {"POSITION": self.vectors(pts, True)}, "mode": 1, "material": self.material(paint)})
        self.known[id(node)] = None
        if prims:
            self.meshes.append({"name": node.name, "primitives": prims})
            self.known[id(node)] = len(self.meshes) - 1
        return self.known[id(node)]

    def node(self, n, shift=(0.0, 0.0, 0.0)):
        i = len(self.nodes)
        out = {"name": n.name}
        self.nodes.append(out)
        mesh = self.mesh(n.mesh or n, shift)
        if mesh is not None:
            out["mesh"] = mesh
        if n is not self.m.root:
            out["translation"] = [round(c, 4) + 0.0 for c in turn(n.at)]
            if n.train:                 # to starboard of ahead: clockwise from above
                a = -math.radians(n.train) / 2
                out["rotation"] = [0, round(math.sin(a), 6), 0, round(math.cos(a), 6)]
            elif n.elevate:
                a = -math.radians(n.elevate) / 2
                out["rotation"] = [round(math.sin(a), 6), 0, 0, round(math.cos(a), 6)]
        kids = []
        for c in n.children:
            c.at = add(c.at, shift)
            kids.append(self.node(c))
        if kids:
            out["children"] = kids
        return i

    def bytes(self):
        self.bin += b"\0" * (-len(self.bin) % 4)
        j = json.dumps({**self.json, "buffers": [{"byteLength": len(self.bin)}]}, separators=(",", ":"), ensure_ascii=False).encode()
        j += b" " * (-len(j) % 4)
        return (struct.pack("<4sII", b"glTF", 2, 28 + len(j) + len(self.bin)) + struct.pack("<I4s", len(j), b"JSON") + j
                + struct.pack("<I4s", len(self.bin), b"BIN\0") + bytes(self.bin))


def unpack(b):
    n = struct.unpack("<I", b[12:16])[0]
    return json.loads(b[20:20 + n]), b[28 + n:]


def same(a, b):
    """whether two .glb files are one model: the same structure, and every number within a ten-thousandth"""
    try:
        (ja, ba), (jb, bb) = unpack(a), unpack(b)
    except (ValueError, struct.error):
        return False

    def near(x, y):
        if isinstance(x, (int, float)) and isinstance(y, (int, float)) and not isinstance(x, bool):
            return abs(x - y) < 1.5e-4
        if isinstance(x, dict) and isinstance(y, dict):
            return x.keys() == y.keys() and all(near(x[k], y[k]) for k in x)
        if isinstance(x, list) and isinstance(y, list):
            return len(x) == len(y) and all(near(p, q) for p, q in zip(x, y))
        return x == y
    if len(ba) != len(bb) or not near(ja, jb):
        return False
    for v, acc in ((ja["bufferViews"][q["bufferView"]], q) for q in ja["accessors"]):
        x, y = ba[v["byteOffset"]:v["byteOffset"] + v["byteLength"]], bb[v["byteOffset"]:v["byteOffset"] + v["byteLength"]]
        if x == y:
            continue
        if acc["componentType"] != 5126:
            return False
        f = f"<{len(x) // 4}f"
        if any(abs(p - q) > 1.5e-2 for p, q in zip(struct.unpack(f, x), struct.unpack(f, y))):
            return False
    return True


def main():
    args = sys.argv[1:]
    check = args == ["check"]
    sources = records.load_yaml(RECORDS / "SOURCES.yml")
    files = sorted(DIR.glob("*.yml"))
    if not check and args:
        files = [DIR / f"{a}.yml" for a in args]
    stale = [p for p in DIR.glob("*.glb") if not p.with_suffix(".yml").exists()]
    for p in stale:
        print(f"{rel(p)}: no {p.stem}.yml it is built from")
    bad = len(stale)
    for p in files:
        data = records.load_yaml(p)
        missing = [s for s in data.get("sources", []) if s not in sources]
        if missing:
            raise SystemExit(f"{rel(p)}: sources {missing} not in SOURCES.yml")
        g = Glb(Model(data, p))
        new, out = g.bytes(), p.with_suffix(".glb")
        old = out.read_bytes() if out.exists() else b""
        if same(old, new) if old else False:
            continue
        if check:
            bad += 1
            print(f"{rel(out)}: {'out of date' if old else 'missing'} (run build_models.py)")
            continue
        out.write_bytes(new)
        print(f"wrote {rel(out)}: {g.counts[0]:,} triangles, {len(g.nodes)} nodes, {len(new) / 1e6:.1f} MB")
    print(f"models: {len(files)}, {bad} problems" if check else f"models: {len(files)} read")
    if bad:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
