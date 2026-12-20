"""The examples as one PDF: every example book under examples/, built (unless asked not to) and bound in order of
its folder's name behind a contents page, each with a bookmark, into examples/examples.pdf.

  wwii-book specimen [--no-build] [-o examples/examples.pdf]

A request that could not be prepared (a scan the cache lacks and the network refuses) keeps its placeholder, and the
contents page names the example it is in, so the PDF never passes a placeholder off as the figure."""
from __future__ import annotations

import re
from pathlib import Path

import pymupdf

from . import paths
from .build import build

EXAMPLES = paths.KIT / "book" / "examples"


def _title(typ: Path) -> str:
    """The example's first heading, or its folder's name."""
    for pat in (r"^=\s+(.+)$", r"^\s*title:\s*\[([^\]]+)\]", r"[(,]\s*title:\s*\[([^\]]+)\],\s*when",
                r"#part-title\[([^\]]+)\]"):
        m = re.search(pat, typ.read_text(), re.M)
        if m:
            return re.sub(r"[_*\\]", "", m.group(1)).strip()
    return typ.parent.name


def _lede(typ: Path) -> str:
    """The example's opening comment, its first sentence: what it shows."""
    lines = []
    for line in typ.read_text().splitlines():
        if not line.startswith("//"):
            break
        t = line[2:].strip()
        if t.startswith("uv run"):
            break
        lines.append(t)
    text = " ".join(lines).split(": ", 1)[0]
    text = text if len(text) < 160 else text[:160].rsplit(" ", 1)[0] + " …"
    return text if text.endswith((".", "…")) else text + "."


def specimen(out: Path | None = None, do_build: bool = True) -> dict:
    out = out or EXAMPLES / "examples.pdf"
    books = sorted(EXAMPLES.glob("*/book.typ"))
    parts, failed = [], {}
    for typ in books:
        pdf = typ.with_suffix(".pdf")
        if do_build:
            r = build(str(typ))
            if r.failed:
                failed[typ.parent.name] = [k for k, _ in r.failed]
        if pdf.exists():
            parts.append((typ, pdf))
    doc = pymupdf.open()
    doc.new_page(width=612, height=792)
    toc, rows = [[1, "Contents", 1]], []
    for typ, pdf in parts:
        src = pymupdf.open(pdf)
        start = doc.page_count + 1
        doc.insert_pdf(src)
        toc.append([1, f"{typ.parent.name}: {_title(typ)}", start])
        rows.append((typ.parent.name, _title(typ), _lede(typ), start, src.page_count, failed.get(typ.parent.name)))
    contents = doc[0]
    for name, f in (("sans", "IBMPlexSansCondensed-Regular.ttf"), ("sansb", "IBMPlexSansCondensed-SemiBold.ttf")):
        contents.insert_font(fontname=name, fontfile=str(paths.FONTS / f))
    y = 72
    contents.insert_text((54, y), "wwii-book: the example books", fontname="sansb", fontsize=16)
    y += 20
    contents.insert_text((54, y), "Built from the public records alone. Each is book/examples/<name>/book.typ.",
                         fontname="sans", fontsize=8.5, color=(0.35, 0.35, 0.35))
    y += 26
    for name, title, lede, start, n, miss in rows:
        contents.insert_text((54, y), f"{start}", fontname="sansb", fontsize=9.5)
        contents.insert_text((84, y), f"{title}", fontname="sansb", fontsize=9.5)
        contents.insert_text((420, y), f"{name} · {n} pp.", fontname="sans", fontsize=8, color=(0.35, 0.35, 0.35))
        y += 12
        box = pymupdf.Rect(84, y - 8, 558, y + 26)
        contents.insert_textbox(box, lede + (f" Not prepared here, so drawn as a placeholder: {', '.join(miss)}."
                                             if miss else ""), fontname="sans", fontsize=7.5)
        y += 38
        contents.insert_link({"kind": pymupdf.LINK_GOTO, "page": start - 1,
                              "from": pymupdf.Rect(54, y - 52, 558, y - 38)})
    doc.set_toc(toc)
    doc.save(out, garbage=4, deflate=True)
    return {"pdf": out, "pages": doc.page_count, "examples": len(rows), "failed": failed}
