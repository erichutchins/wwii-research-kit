"""The examples as one PDF: every example book under examples/, built (unless asked not to) at the page its header gives
it (`--input first-page=N`, so an opening faces the page it was designed beside) and bound in that order behind a title
page (examples/title.typ) with a bookmark each, into examples/examples.pdf. It opens as two-page spreads, each page
shown at its trim, without the bleed.

  wwii-book specimen [--no-build] [-o examples/examples.pdf]

A request that could not be prepared (a scan the cache lacks and the network refuses) is reported as a failure, not a
placeholder to publish: the examples are what a reader sees first."""
from __future__ import annotations

import io
import json
import re
import shutil
import tempfile
from pathlib import Path

import pymupdf
import typst
from PIL import Image

from . import paths
from .build import build
from .press import trim_box

EXAMPLES = paths.KIT / "book" / "examples"
PAGE = re.compile(r"^//.*--input first-page=(\d+)", re.M)


def _title(typ: Path) -> str:
    """The example's title, as its opener sets it, or its folder's name."""
    m = re.search(r"^\s*title:\s*\[([^\]]+)\]", typ.read_text(), re.M)
    return re.sub(r"[_*\\]", "", m.group(1)).strip() if m else typ.parent.name


def _line(typ: Path) -> str:
    """What it shows: its opening comment's first sentence."""
    lines = []
    for line in typ.read_text().splitlines():
        if not line.startswith("//"):
            break
        lines.append(line[2:].strip())
    return re.split(r"(?<=\.)\s", " ".join(lines), maxsplit=1)[0]


def _first(typ: Path) -> int:
    m = PAGE.search(typ.read_text())
    if not m:
        raise ValueError(f"{typ}: its header has no build line with --input first-page=N, so it has no place in the PDF")
    return int(m.group(1))


def _title_page(rows: list[dict], docs: list[pymupdf.Document]) -> pymupdf.Document:
    with tempfile.TemporaryDirectory() as t:
        tmp = Path(t)
        shutil.copy(EXAMPLES / "title.typ", tmp / "title.typ")
        for i, (row, doc) in enumerate(zip(rows, docs)):
            row["pictures"] = [f"p{i}-{k}.png" for k in range(2)]
            for k, name in enumerate(row["pictures"]):
                doc[k].get_pixmap(dpi=110).save(tmp / name)
        (tmp / "rows.json").write_text(json.dumps(rows))
        pdf = typst.compile(str(tmp / "title.typ"), root=str(tmp), package_path=str(paths.TYPST),
                            font_paths=[str(paths.FONTS)])
    return pymupdf.open(stream=pdf, filetype="pdf")


def _lighten(doc: pymupdf.Document, dpi: float = 200, quality: int = 88) -> None:
    """Every scan and photograph at no more than `dpi` where it is set, as a JPEG: at print size they are 40 MB. Not
    MuPDF's own rewrite_images, which garbles the grey scans."""
    sizes: dict[int, float] = {}
    where: dict[int, int] = {}
    for n, page in enumerate(doc.pages()):
        for im in page.get_image_info(xrefs=True):
            if im["xref"] and not im["has-mask"]:
                sizes[im["xref"]] = max(sizes.get(im["xref"], 0.0), pymupdf.Rect(im["bbox"]).width)
                where[im["xref"]] = n
    for xref, width in sizes.items():
        raw = doc.extract_image(xref)
        img = Image.open(io.BytesIO(raw["image"]))
        img = img.convert("L" if img.mode in ("1", "L", "LA") else "RGB")
        w = round(width / 72 * dpi)
        if img.width > w:
            img = img.resize((w, round(img.height * w / img.width)), Image.Resampling.LANCZOS)
        buf = io.BytesIO()
        img.save(buf, "JPEG", quality=quality)
        if len(buf.getvalue()) < len(raw["image"]):
            doc[where[xref]].replace_image(xref, stream=buf.getvalue())


def specimen(out: Path | None = None, do_build: bool = True) -> dict:
    out = out or EXAMPLES / "examples.pdf"
    books = sorted(EXAMPLES.glob("*/book.typ"), key=_first)
    failed, rows, docs = {}, [], []
    page = 2
    for typ in books:
        first = _first(typ)
        if first != page:
            raise ValueError(f"{typ}: starts at page {first}, but the one before it ends at {page - 1}")
        if do_build:
            r = build(str(typ), inputs={"first-page": str(first)})
            if r.failed:
                failed[typ.parent.name] = [k for k, _ in r.failed]
        src = pymupdf.open(typ.with_suffix(".pdf"))
        for i, p in enumerate(src.pages()):
            box = trim_box(tuple(p.mediabox), recto=(first + i) % 2 == 1)
            p.set_cropbox(pymupdf.Rect(box))
        docs.append(src)
        rows.append({"title": _title(typ), "line": _line(typ), "page": first})
        page += src.page_count
    doc = _title_page(rows, docs)
    for src in docs:
        doc.insert_pdf(src)
    # each spread on the title page opens its example: linked here, since the pages are bound in after it is set
    spreads = sorted({round(i["bbox"][1]): i["bbox"] for i in doc[0].get_image_info()}.items())
    for row, (_, (x0, y0, _, y1)) in zip(rows, spreads):
        doc[0].insert_link({"kind": pymupdf.LINK_GOTO, "page": row["page"] - 1, "to": pymupdf.Point(0, 0),
                            "from": pymupdf.Rect(x0, y0, 612 - 54, y1)})
    doc.set_toc([[1, "Three examples" if len(rows) == 3 else "The examples", 1]]
                + [[1, r["title"], r["page"]] for r in rows])
    doc.set_metadata({"title": "WWII research kit: book examples"})
    doc.set_pagelayout("TwoPageRight")
    _lighten(doc)
    doc.save(out, garbage=4, deflate=True)
    return {"pdf": out, "pages": doc.page_count, "examples": len(rows), "failed": failed}
