"""A QR code as SVG, square modules, high error correction (so a silhouette can later sit in its centre)."""
from pathlib import Path

import segno

from .solid import mix


def svg(url: str, dest: Path, dark: str = "#000000") -> Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    segno.make(url, error="h").save(str(dest), kind="svg", dark=dark, light=None, border=0, scale=10, xmldecl=False,
                                     svgns=True, nl=False)
    return dest


CARD, CARD_EDGE, CARD_INK = "#eadcb4", "#b9a77c", "#231f1a"
CTA_INK = "#8a5a0b"       # the book's call-to-action ink (core.typ tokens.cta-ink): the card's caption sends a reader on
HOLE = "#1d1a16"          # the dark backing seen through a hole
LIP = "#c9b78c"           # the card's cut edge, lit from the top left, inside a hole's top and left
LIP_ON_HOLE = mix(LIP, 0.55, HOLE)   # drawn solid: the lip at 55 per cent over the backing, as it looked translucent
MONO = "Courier Prime, Courier New, monospace"
COND = "IBM Plex Sans, IBM Plex Sans Condensed, Arial Narrow, sans-serif"


def _esc(s: str) -> str:
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def punch(url: str, dest: Path, fields: tuple[str, ...] = (), caption: str = "Scan to see it move",
          m: float = 2.6, heads: tuple[str, ...] = (), ratio: float | None = 1.85) -> Path:
    """The QR code as a punched card: buff stock with its corner cut, the code's modules punched through as an IBM
    card's holes turned to lie along the card's long way, so the dark backing shows through, each with the card's
    cut edge. The three finder squares are die-cut windows (one square ring and one square, each a single hole), since
    a scanner needs them unbroken. Four modules of plain card round the code are its quiet zone; on a card with headings,
    three to the right and below, the code centred in the card's height.

    `fields`: the typed fields down the card's left side, each a ship, a convoy, a date-time group; a field's lines
    split at "\n" ("U.S.S. BANG\n(SS-385)"); the first field in bold. The left side is as wide as the longest line,
    so no type reaches the quiet zone.

    `heads`, one for each field, gives the card printed headings: each field gets a small printed heading ("VESSEL",
    "DATE-TIME GROUP"), a printed rule runs beside the fields, and the column numbers run along its bottom edge, outside
    the quiet zone. (No interpreter's line along the top: it would only repeat the fields, and the code is as tall as
    the card's height allows.) `ratio` stretches the card to that width over height (1.85 by default; a tabulating
    card is 2.27); the extra width goes to the fields' side, so the code keeps its size. `ratio=None` gives the
    squarer card, as wide as its fields need.

    The card's shape is fixed by the code and by its type at its smallest; the fields are then set as large as the left
    side holds (up to 2 times, the headings and caption 1.45; about 9 to 10 pt on a 3 in card with headings), so on a
    stretched card the larger type never moves the code or enlarges the card. A squarer card widens its left side for
    1.6 times the type, its code at the same printed width about a tenth smaller (1.08 in at 2.2 in). Studied against eleven other styles, read clean and in simulated phone
    photographs by two decoders."""
    q = segno.make(url, error="m")
    M = [[bool(v) for v in row] for row in q.matrix]
    N = len(M)
    side, quiet = N * m, 4 * m
    # the type, at scale 1: the fields' bold first line and regular lines (Courier, 0.6 em a character), the printed
    # headings and the caption (IBM Plex Sans Condensed, about 0.52 and 0.42 em a character, the headings spaced 0.5)
    BOLD, REGULAR, HEAD, CAPTION = 7.0, 6.2, 4.6, 6.0
    FIELD_MIN, FIELD_MAX, HEAD_MAX = 1.6, 2.0, 1.45     # how far the fields, and the headings and caption, may grow
    lines: list[tuple[str, bool | str | None]] = []   # (text, True bold / False regular / "head" / None a gap)
    for k, f in enumerate(fields):
        if k:
            lines.append(("", None))
        if heads:
            lines.append((heads[k], "head"))
        lines += [(ln, k == 0) for ln in f.split("\n")]

    def size(kind):
        return HEAD if kind == "head" else BOLD if kind is True else REGULAR

    def advance(kind, s):           # from the line before's baseline to this one's, the fields' type at scale s
        h = min(s, HEAD_MAX)
        return 0.5 * REGULAR * s if kind is None else 1.25 * HEAD * h if kind == "head" else 1.0 * size(kind) * s

    def width(t, kind):
        return len(t) * (size(kind) * 0.52 + 0.5 if kind == "head" else size(kind) * 0.6)

    widest = max([width(t, k) for t, k in lines if k is not None] + [40.0])

    def tall(s):                    # the fields, the last line's descent, and the caption below them
        return sum(advance(k, s) for _, k in lines) + 0.3 * REGULAR * s + 0.75 * CAPTION * min(s, HEAD_MAX)
    bottom = 6.0 if heads else 0.0      # the column numbers
    # a card with headings: three modules' quiet zone to the right and below (the code nearer the size the card's
    # height allows), the column numbers below that, and the code centred in the height, as much card above it
    near = 3 * m if heads else quiet
    margin = near + bottom if heads else quiet + 2
    H = side + 2 * margin if heads else side + 2 * quiet + 4
    # the card's shape is set as it was with the type at scale 1 (the left side as wide as the longest line, or the
    # ratio's), and then the fields are set as large as that left side holds, up to 2 times (the headings and caption
    # up to 1.45), the lines close, as a typed card's are; where that is under 1.6 times (a squarer card, its
    # left side only as wide as its type), the left side widens for 1.6, the code at the card's printed width shrinking. The fields never reach the caption, nor the caption the column numbers.
    x0, gap = 9.0, 3.0                  # the fields' left edge, clear of the cut corner; their gap before the quiet zone
    left = 16 + widest + 2
    if ratio:
        left = max(left, ratio * H - side - quiet - near)
    y_top, y_cap = 5.0, H - bottom - 6.0      # the fields' top; the caption's baseline
    lo, hi = 0.5, FIELD_MAX
    for _ in range(30):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if tall(mid) <= y_cap - y_top - 5.0 else (lo, mid)
    fit_h = lo
    fit_w = (left - x0 - gap) / widest
    scale = min(FIELD_MAX, fit_h, max(fit_w, FIELD_MIN))
    left = max(left, x0 + gap + scale * widest)
    W = left + side + quiet + near
    qx, qy = left + quiet, margin
    hscale = min(scale, HEAD_MAX)
    cap_size = min(CAPTION * hscale, (left - x0 - gap) / (max(len(caption), 1) * 0.42))
    card = f"M12,0 H{W:.1f} V{H:.1f} H0 V12 Z"
    # a faint shadow under the card, down and to the right: three offset copies of its outline, each fainter, so it
    # stays vector and soft without a blur filter (which a PDF would rasterise); it lies outside the quiet zone. Each
    # copy is solid, the grey its stack of faint blacks (3.5, 5 and 7 per cent, one over another) makes on white paper,
    # so the press sees no transparency
    b, clear = [], 1.0
    for d, a in ((2.2, 0.035), (1.5, 0.05), (0.8, 0.07)):
        clear *= 1 - a
        b.append(f'<path d="{card}" transform="translate({d:.1f},{d * 1.3:.1f})" fill="{mix("#000000", 1 - clear)}"/>')
    b.append(f'<path d="{card}" fill="{CARD}" stroke="{CARD_EDGE}" stroke-width="0.6"/>')
    printed = mix("#9a4a32", 0.85, CARD)        # the stock's own printing: a red-brown
    faint = mix("#9a4a32", 0.42, CARD)
    if heads:
        b.append(f'<path d="M{left - 1:.1f},{qy:.1f} V{qy + side:.1f}" stroke="{printed}" stroke-width="0.35"/>')
        for col in range(int((W - 20) / 4.4)):
            if col == 0 or (col + 1) % 10 == 0:
                b.append(f'<text x="{16 + col * 4.4:.1f}" y="{H - 1.4:.1f}" font-family="{MONO}" font-size="4.2" '
                         f'text-anchor="middle" fill="{faint}">{col + 1}</text>')
    y = y_top
    for t, kind in lines:
        y += advance(kind, scale)
        if kind is None:
            continue
        if kind == "head":
            b.append(f'<text x="{x0:.1f}" y="{y:.1f}" font-family="{COND}" font-size="{HEAD * hscale:.2f}" '
                     f'letter-spacing="{0.5 * hscale:.2f}" fill="{printed}">{_esc(t)}</text>')
        else:
            b.append(f'<text x="{x0:.1f}" y="{y:.1f}" font-family="{MONO}" font-size="{size(kind) * scale:.2f}" '
                     f'font-weight="{"bold" if kind else "normal"}" fill="{CARD_INK}">{_esc(t)}</text>')
    b.append(f'<text x="{x0:.1f}" y="{y_cap:.1f}" font-family="{COND}" font-size="{cap_size:.2f}" fill="{CTA_INK}" '
             f'font-style="italic">{_esc(caption)}</text>')

    def hole(x, y, w, h, rx=0.0):
        b.append(f'<rect x="{x:.2f}" y="{y:.2f}" width="{w:.2f}" height="{h:.2f}" rx="{rx:.2f}" fill="{HOLE}"/>')
        t = min(w, h) * 0.12
        b.append(f'<path d="M{x:.2f},{y + h:.2f} V{y:.2f} H{x + w:.2f} v{t:.2f} H{x + t:.2f} V{y + h:.2f} Z" '
                 f'fill="{LIP_ON_HOLE}"/>')

    corners = ((0, 0), (0, N - 7), (N - 7, 0))
    for r0, c0 in corners:
        x0, y0 = qx + c0 * m, qy + r0 * m
        b.append(f'<path d="M{x0:.2f},{y0:.2f} h{7 * m:.2f} v{7 * m:.2f} h{-7 * m:.2f} Z M{x0 + m:.2f},{y0 + m:.2f} '
                 f'v{5 * m:.2f} h{5 * m:.2f} v{-5 * m:.2f} Z" fill="{HOLE}" fill-rule="evenodd"/>')
        t = m * 0.14
        b.append(f'<path d="M{x0:.2f},{y0 + 7 * m:.2f} V{y0:.2f} H{x0 + 7 * m:.2f} v{t:.2f} H{x0 + t:.2f} '
                 f'V{y0 + 7 * m:.2f} Z" fill="{LIP_ON_HOLE}"/>')
        hole(x0 + 2 * m, y0 + 2 * m, 3 * m, 3 * m)
    for r in range(N):
        for c in range(N):
            if M[r][c] and not any(r0 <= r < r0 + 7 and c0 <= c < c0 + 7 for r0, c0 in corners):
                x, y = qx + c * m, qy + r * m
                hole(x + m * 0.02, y + m * 0.24, m * 0.96, m * 0.52, m * 0.05)
    dest.parent.mkdir(parents=True, exist_ok=True)
    Ws, Hs = W + 3, H + 3.5             # room for the shadow
    dest.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="{Ws:.1f}pt" height="{Hs:.1f}pt" '
                    f'viewBox="0 0 {Ws:.1f} {Hs:.1f}">{"".join(b)}</svg>')
    return dest
