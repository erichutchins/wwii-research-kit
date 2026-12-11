# /// script
# requires-python = ">=3.9"
# dependencies = ["pyyaml"]
# ///
"""Decode the Imperial Japanese Navy's kana position codes (地点符号), 1944-45.

Aircraft contact reports give positions as four characters, e.g. 「メキ三ツ」: column kana, row kana, then a digit
and a kana that place the point inside the square; some signals add a fifth kana, the large block (ヘ, ヤ). The two
kana name a 20' x 20' square. Both edges of the Navy's position chart print one sequence of 45 kana, 15° of 20'
squares, columns running east and rows running south, starting again every 15° (reference/jgrid/key.yml). Without
a large block or --near, a code names a square in every 15° repeat: the tool gives the one inside 120-135E and the
rows of each repeat from the equator to 45N. How the digit and last kana subdivide the square is not yet known.

The key and anchors are hand-edited in reference/jgrid/ (guides/JAPANESE-GRID.md).

  python3 tools/jgrid.py decode メキ三ツ [--near 27,130] [--grid ship]
  python3 tools/jgrid.py encode 26-50N 129-30E   the square's two kana, aircraft and ship codes
  python3 tools/jgrid.py check          the anchors against the key: inside their square, and where in it?
  python3 tools/jgrid.py key            the sequence and where each grid puts it
"""
import csv
import math
import sys

from records import REFERENCE, load_yaml

DATA = REFERENCE / "jgrid"
TESTED = {"firm", "second-hand"}   # anchors that must fall in their square; the rest are reported, not tested


def deg(text):
    """'129-40E' -> 129.667; S and W negative."""
    d, m = text[:-1].split("-")
    v = int(d) + int(m) / 60
    return -v if text[-1] in "SW" else v


def dm(v, pos, neg):
    v_abs = abs(v) + 1e-9
    return f"{int(v_abs)}-{round(v_abs % 1 * 60):02d}{pos if v >= 0 else neg}"


def load_key():
    return load_yaml(DATA / "key.yml")


def squares(code, key, grid="aircraft", near=None):
    """Every square the code can name: [(south, north, west, east)]; with `near` (lat, lon), the repeat nearest it.
    The large block (the fifth character of an aircraft code, the first of a ship code) narrows the repeats."""
    seq, side, period = key["sequence"], key["square_minutes"] / 60, key["period_degrees"]
    g = key["grids"][grid]
    if grid == "ship":
        block, col, row = code[:1], code[1:2], code[2:3]
    else:
        col, row, block = code[:1], code[1:2], code[4:5]
    if not col or not row or col not in seq or row not in seq:
        return []
    west0 = deg(g["column_origin"]) + seq.index(col) * side
    south0 = deg(g["row_origin"]) - seq.index(row) * side
    if near:
        return [(s, s + side, w, w + side)
                for s in [south0 + round((near[0] - side / 2 - south0) / period) * period]
                for w in [west0 + round((near[1] - side / 2 - west0) / period) * period]]
    box = key["blocks"].get(block)
    lon_lo, lon_hi = (box["west"], box["east"]) if box else (120, 135)
    lat_lo, lat_hi = (box["south"], box["north"]) if box else (0, 45)
    wests = [west0 + k * period for k in range(-12, 12) if lon_lo - 1e-9 <= west0 + k * period < lon_hi - 1e-9]
    souths = [south0 + k * period for k in range(-6, 6) if lat_lo - 1e-9 <= south0 + k * period < lat_hi - 1e-9]
    return [(s, s + side, w, w + side) for s in souths for w in wests]


def encode(lat, lon, key, grid="aircraft"):
    """The column and row kana of the square a point lies in: encode(22.283, 129.917, key) -> 'メリ'."""
    seq, side, g = key["sequence"], key["square_minutes"] / 60, key["grids"][grid]
    col = math.floor((lon - deg(g["column_origin"])) / side + 1e-9)
    row = -math.floor((lat - deg(g["row_origin"])) / side + 1e-9)
    return seq[col % len(seq)] + seq[row % len(seq)]


def describe(code, key, grid="aircraft", near=None):
    found = squares(code, key, grid, near)
    if not found:
        return f"{code}: a kana not in the sequence, or no such square inside the large block"
    sub = code[3:5] if grid == "ship" else code[2:4]
    lines = [f"{code} [{grid}]: {dm(s, 'N', 'S')} to {dm(n, 'N', 'S')}, {dm(w, 'E', 'W')} to {dm(e, 'E', 'W')}; "
             f"centre {dm((s + n) / 2, 'N', 'S')} {dm((w + e) / 2, 'E', 'W')}" for s, n, w, e in found]
    return "\n".join(lines) + f"\n  (subdivision {sub or '-'} not decoded)"


def check(key):
    """Each anchor's distance from the square its code names; returns the count of tested anchors more than 10 nm
    outside (TESTED: the anchors whose code and position are both read from a record or a war history)."""
    bad = 0
    with open(DATA / "anchors.csv", encoding="utf-8") as f:
        for a in csv.DictReader(f):
            if not a["lat"] or " or " in a["code"] or a["code"][0] == "?":
                print(f"{a['id']:4} {a['code']:10} skipped (no position, or ambiguous code)")
                continue
            lat, lon = float(a["lat"]), float(a["lon"])
            found = squares(a["code"], key, near=(lat, lon))
            if not found:
                print(f"{a['id']:4} {a['code']:10} not decoded")
                bad += a["status"] in TESTED
                continue
            s, n, w, e = found[0]
            dlat = max(s - lat, 0, lat - n) * 60
            dlon = max(w - lon, 0, lon - e) * 60 * math.cos(math.radians(lat))
            off = math.hypot(dlat, dlon)
            miss = off > 10 and a["status"] in TESTED
            bad += miss
            side = key["square_minutes"] / 60
            where = f"{(lon - w) / side:.2f} E, {(lat - s) / side:.2f} N of SW corner"  # for the subdivision
            verdict = "inside" if off == 0 else f"{off:.0f} nm outside"
            print(f"{a['id']:4} {a['code']:10} {verdict:16} {a['status']:18} ({where}){'  FAILS' if miss else ''}")
    return bad


def main(argv):
    key = load_key()
    cmd = argv[0] if argv else ""
    grid = argv[argv.index("--grid") + 1] if "--grid" in argv else "aircraft"
    near = tuple(float(x) for x in argv[argv.index("--near") + 1].split(",")) if "--near" in argv else None
    if cmd == "decode" and len(argv) > 1:
        print(describe(argv[1], key, grid, near))
    elif cmd == "encode" and len(argv) > 2:
        lat, lon = deg(argv[1]), deg(argv[2])
        print(f"{argv[1]} {argv[2]}: aircraft {encode(lat, lon, key)}, ship {encode(lat, lon, key, 'ship')}"
              " (the ship code adds the large block before them)")
    elif cmd == "check":
        sys.exit(1 if check(key) else 0)
    elif cmd == "key":
        print(f"{len(key['sequence'])} kana, {key['square_minutes']}' squares, period {key['period_degrees']}°:")
        print(key["sequence"])
        for name, g in key["grids"].items():
            print(f"{name}: column {key['sequence'][0]} from {g['column_origin']} eastward, "
                  f"row {key['sequence'][0]} from {g['row_origin']} southward ({g['seen']})")
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main(sys.argv[1:])
