# /// script
# requires-python = ">=3.11"
# dependencies = []
# ///
"""The Navy rating badges the book package draws (components/insignia.typ), written as SVG into its insignia/ folder.

The eagle and the machinist's mates' propeller are traced (potrace) from the Machinist's Mate, Second Class badge on
Plate 65 of the United States Navy Uniform Regulations, 1941 (archive.org 1941-usn-uniformregs, public domain mark;
its PDF page 167, rendered at 300 dpi, the eagle and the propeller thresholded white on the badge's dark blue):
eagle.svg and prop.svg in that folder. The rest is drawn to the regulation's words (article 8-2, pp. 26-27): a pentagon of dark
blue, its sides 4 in apart, its top 1/4 in above the eagle's wing tips and its foot 1/4 in below the lower chevron;
scarlet chevrons 3/8 in wide, 1/4 in apart; a chief's arch of one 3/8 in stripe between the ends of the upper
chevron, the specialty mark under it and the eagle resting on it; for a chief (a silver badge) the eagle and mark in
silver, for a petty officer in white silk. A motor machinist's mate's propeller carries the letters M and O, as
a 1943 portrait of a motor machinist's mate in blues shows it (a family's photograph, not public). The arch's rise follows Plate 65's chief boatswain's mate's badge.

    uv run kit/book/insignia/badges.py      (from the kit: uv run book/insignia/badges.py)
"""
import math
import re
from pathlib import Path

HERE = Path(__file__).resolve().parents[1] / "src" / "wwiibook" / "typst" / "local" / "wwii-book" / "0.1.0" / "components" / "insignia"
NAVY, SCARLET, WHITE, SILVER = "#1b2240", "#b3262e", "#f2efe6", "#c9ccd1"
W = 400                      # hundredths of an inch: the badge 4 in wide
T, GAP, X0, X1, DROP = 37.5, 25, 37.5, 362.5, 65


def traced(name: str, x: float, y: float, w: float, h: float, fill: str) -> str:
    """A potrace trace placed in a box (its aspect kept, centred), in one colour."""
    s = (HERE / name).read_text()
    vb = re.search(r'viewBox="([^"]+)"', s).group(1)
    body = s[s.index("<g "):s.rindex("</svg>")].replace('fill="#000000"', f'fill="{fill}"')
    return (f'<svg x="{x}" y="{y}" width="{w}" height="{h}" viewBox="{vb}" '
            f'preserveAspectRatio="xMidYMid meet">{body}</svg>')


def chevron(y: float) -> str:
    """A chevron, point down, its upper edge's ends at height y."""
    cx = W / 2
    return (f'<polygon fill="{SCARLET}" points="{X0},{y} {cx},{y + DROP} {X1},{y} {X1},{y + T} {cx},{y + DROP + T} '
            f'{X0},{y + T}"/>')


def letters(x: float, y: float, size: float, fill: str) -> str:
    """The motor machinist's mates' M and O beside the propeller's upper blade, as the 1943 portrait shows them."""
    style = f'font-family="IBM Plex Sans, Arial, sans-serif" font-weight="bold" font-size="{size}" fill="{fill}" text-anchor="middle"'
    return (f'<text x="{x - size * 1.1}" y="{y}" {style}>M</text>'
            f'<text x="{x + size * 1.1}" y="{y}" {style}>O</text>')


def badge(chief: bool, n: int = 3, motor: bool = False) -> str:
    fg = SILVER if chief else WHITE
    out = []
    eagle_h = 175
    if chief:
        a = (X1 - X0) / 2
        rise = 104                                     # the arch's rise over its span (Plate 65)
        r = (a * a + rise * rise) / (2 * rise)
        top = 25 + eagle_h - 5
        cy = top + r
        y_end = cy - math.sqrt(r * r - a * a)
        a0, a1 = math.atan2(y_end - cy, -a), math.atan2(y_end - cy, a)
        pts = [(W / 2 + r * math.cos(a0 + (a1 - a0) * i / 40), cy + r * math.sin(a0 + (a1 - a0) * i / 40)) for i in range(41)]
        ri = r - T
        pts += [(W / 2 + ri * math.cos(a1 + (a0 - a1) * i / 40), cy + ri * math.sin(a1 + (a0 - a1) * i / 40)) for i in range(41)]
        arch = f'<polygon fill="{SCARLET}" points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in pts)}"/>'
        y0 = y_end
        pt = top + T + (36 if motor else 4)
        mark = traced("prop.svg", W / 2 - 60, pt, 120, y_end + DROP - pt - 10, fg)
    else:
        arch = ""
        y0 = 25 + eagle_h + 40
        mark = traced("prop.svg", W / 2 - 45, 25 + eagle_h + 4, 90, y0 + DROP - (25 + eagle_h) - 14, fg)
    bottom = y0 + (n - 1) * (T + GAP) + T
    H = bottom + DROP + 25
    side = bottom + 25
    out.append(f'<polygon fill="{NAVY}" points="0,0 {W},0 {W},{side} {W / 2},{H} 0,{side}"/>')
    out.append(arch)
    out += [chevron(y0 + k * (T + GAP)) for k in range(n)]
    out.append(mark)
    if motor:
        out.append(letters(W / 2, top + T + 36, 32, fg))
    out.append(traced("eagle.svg", W / 2 - 115, 25, 230, eagle_h, fg))
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H:.1f}" width="{W / 100}in" '
            f'height="{H / 100:.2f}in">{"".join(out)}</svg>')


def cuff(n: int = 3) -> str:
    """A seaman's dress jumper cuff (article 8-6): stripes of white tape 3/16 in wide laid round the cuff, midway between
    its top and bottom, 1/4 in apart, their ends joined by tape at the opening; a seaman first class wears three. The
    cuff's shape follows Plate 44's blue dress jumper."""
    w, top, cuff_h = 300, 0, 190                      # hundredths of an inch: the cuff, flattened
    t, gap = 18.75, 25
    out = [f'<rect x="0" y="0" width="{w}" height="{cuff_h}" fill="{NAVY}"/>',
           f'<line x1="{w - 14}" y1="0" x2="{w - 14}" y2="{cuff_h}" stroke="#0e1226" stroke-width="3"/>']   # the opening
    band = n * t + (n - 1) * gap
    y0 = top + (cuff_h - band) / 2
    xe = w - 34                                        # the opening, where the stripes' ends are joined
    for k in range(n):
        y = y0 + k * (t + gap)
        out.append(f'<rect x="0" y="{y:.1f}" width="{xe + t:.1f}" height="{t}" fill="{WHITE}"/>')
    if n > 1:
        out.append(f'<rect x="{xe}" y="{y0:.1f}" width="{t}" height="{band:.1f}" fill="{WHITE}"/>')
    H = top + cuff_h
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {H}" width="{w / 100}in" height="{H / 100}in">'
            + "".join(out) + "</svg>")


if __name__ == "__main__":
    (HERE / "cmomm.svg").write_text(badge(chief=True, motor=True))
    (HERE / "mm1c.svg").write_text(badge(chief=False))
    (HERE / "s1c.svg").write_text(cuff(3))
    print("cmomm.svg, mm1c.svg, s1c.svg")
