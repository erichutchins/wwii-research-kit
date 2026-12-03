"""A punch list for a book's proofs: every page of one or more volumes as a page a reviewer opens in a browser, pins a
note to the figure that needs work and marks it done, with the cover laid out as the book opens (the front cover
alone, the inside front cover facing page 1, the last page facing the inside back cover, the back cover alone).

The output is a folder for a static host that gives the page a small document store (a claude.ai artifact's `db`
capability: collection `notes`, one document a note, keyed to `pages.json`'s ids). Elsewhere the pages show and the
notes can't be saved, and the page says so.

  wwii-book punchlist book.pdf [--cover cover.pdf] [-o punchlist/]
  wwii-book punchlist punchlist.yml [-o punchlist/]          several volumes, their parts, the page's words
  wwii-book punchlist punchlist.yml --remap old/pages.json   the ids whose page moved since the old build

A manifest, every key but `volumes` and a volume's `interior` optional (paths are relative to the manifest):

  title: Figure punch list
  intro: Every page as last built. Open a page, click the figure that needs work, write what should change.
  kinds: [Map, Chart or diagram, Photo, Caption, Placement, Other]
  width: 704                          # each page's image, pixels wide
  volumes:
    - key: one                        # the ids' prefix: one-001 ... one-front
      label: Volume one
      interior: build/one.pdf
      cover: build/one-cover.pdf      # see COVER below
      spine: 27                       # points; by default the cover's width less two interior pages
      parts:                          # by default the PDF's outline at its top level
        - {name: The opening, first: 1, entry: opening/one.typ}
        - {name: Part one, first: 9}

COVER: a cover PDF of one or two spreads, as the printers take a wrap-around cover: page 1 the outside (back, spine,
front, left to right), page 2 the inside (inside front, spine, inside back). A cover PDF of four single pages is read
as front, inside front, inside back, back.

A page id is the volume's key and the page number (`one-012`), so it moves when pages are added before it: `--remap`
matches each page of an older build's `pages.json` to this one's by its text, and lists the ids that changed, for the
notes still open on them.
"""
from __future__ import annotations

import base64
import json
import re
from dataclasses import dataclass, field
from pathlib import Path

KINDS = ["Map", "Chart or diagram", "Photo", "Caption", "Placement", "Other"]
TITLE = "Figure punch list"
INTRO = ("Every page as last built. Tick “Show as spreads” to see the pages as the book opens. Open a page, "
         "click the figure that needs work, and write what should change. Notes save as they are added.")
PACK_BYTES = 3_000_000          # a pack of page images, at most about this size (one fetch, one published file)
GRAPHIC_DRAWINGS = 20           # a page with this many vector paths, or any image, has a figure on it
SLOTS = ("front", "inside-front", "inside-back", "back")
SLOT_LABELS = {"front": "Front cover", "inside-front": "Inside front cover", "inside-back": "Inside back cover",
               "back": "Back cover"}


@dataclass
class Part:
    name: str
    first: int
    entry: str = ""


@dataclass
class Volume:
    key: str
    label: str
    interior: Path
    cover: Path | None = None
    spine: float | None = None
    parts: list[Part] | None = None      # None: the interior's outline


@dataclass
class Manifest:
    volumes: list[Volume]
    title: str = TITLE
    intro: str = INTRO
    kinds: list[str] = field(default_factory=lambda: list(KINDS))
    width: int = 704


def load(path: Path | str) -> Manifest:
    """A manifest from YAML, or a manifest of one volume from a PDF."""
    path = Path(path)
    if path.suffix.lower() == ".pdf":
        return Manifest([Volume(key="book", label=path.stem, interior=path)])
    import yaml
    raw = yaml.safe_load(path.read_text()) or {}
    base = path.parent
    vols = []
    for v in raw.get("volumes") or []:
        parts = None
        if v.get("parts") is not None:
            parts = [Part(str(p["name"]), int(p["first"]), str(p.get("entry", ""))) for p in v["parts"]]
        vols.append(Volume(key=_key(str(v.get("key") or Path(v["interior"]).stem)),
                           label=str(v.get("label") or v.get("key") or Path(v["interior"]).stem),
                           interior=base / v["interior"], cover=base / v["cover"] if v.get("cover") else None,
                           spine=float(v["spine"]) if v.get("spine") is not None else None, parts=parts))
    if not vols:
        raise ValueError(f"{path}: no volumes")
    if len({v.key for v in vols}) != len(vols):
        raise ValueError(f"{path}: two volumes share a key")
    return Manifest(vols, title=str(raw.get("title", TITLE)), intro=str(raw.get("intro", INTRO)),
                    kinds=[str(k) for k in raw.get("kinds", KINDS)], width=int(raw.get("width", 704)))


def _key(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-") or "book"


def _sig(page) -> str:
    """What a page says, enough to know it again after the pages around it move: its text's first words, the page
    number and running head left out (the two lines a moved page changes), and how many images it holds."""
    lines = [ln.strip() for ln in page.get_text().splitlines() if ln.strip()]
    lines = [ln for ln in lines if not re.fullmatch(r"\d{1,4}", ln)][1:] or lines
    text = re.sub(r"\s+", " ", " ".join(lines))[:160]
    return f"{len(page.get_images())}|{text}"


def _parts(vol: Volume, doc) -> list[Part]:
    if vol.parts is not None:
        return sorted(vol.parts, key=lambda p: p.first)
    toc = [t for t in doc.get_toc() if t[0] == min((t[0] for t in doc.get_toc()), default=1)]
    return [Part(str(title), int(page)) for _, title, page, *_ in toc if page >= 1]


def _part_of(parts: list[Part], n: int) -> Part | None:
    found = None
    for p in parts:
        if p.first <= n:
            found = p
    return found


def cover_panels(cover, interior_size: tuple[float, float], spine: float | None = None):
    """Each cover slot as (page index, clip rectangle in points), from a cover PDF opened with PyMuPDF."""
    import pymupdf
    iw, ih = interior_size
    n = len(cover)
    if n >= 4 and abs(cover[0].rect.width - iw) < 0.25 * iw:
        return {slot: (i, cover[i].rect) for i, slot in enumerate(SLOTS)}
    out = {}
    for i, (left, right) in enumerate((("back", "front"), ("inside-front", "inside-back"))[:n]):
        r = cover[i].rect
        panel = (r.width - spine) / 2 if spine is not None else min(r.width / 2, iw * r.height / ih)
        out[left] = (i, pymupdf.Rect(r.x0, r.y0, r.x0 + panel, r.y1))
        out[right] = (i, pymupdf.Rect(r.x1 - panel, r.y0, r.x1, r.y1))
    return out


def _jpeg(page, width: int, clip=None, quality: int = 72) -> bytes:
    import pymupdf
    rect = clip or page.rect
    zoom = width / rect.width
    pix = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), clip=clip, alpha=False)
    return pix.tobytes("jpeg", jpg_quality=quality)


def build(manifest: Manifest, out: Path | str, quality: int = 72) -> dict:
    """Write index.html, pages.json and img/*.json (packs of page images as data URLs) into `out`."""
    import pymupdf
    out = Path(out)
    (out / "img").mkdir(parents=True, exist_ok=True)
    for old in (out / "img").glob("*.json"):
        old.unlink()
    pages: list[dict] = []
    packs: dict[str, dict[str, str]] = {}
    sizes: dict[str, int] = {}
    counter: dict[str, int] = {}

    def pack_for(vol: str, group: str, nbytes: int) -> str:
        stem = f"{vol}-{_key(group) if group else 'pages'}"
        name = f"img/{stem}-{counter.get(stem, 1)}.json"
        if sizes.get(name, 0) and sizes[name] + nbytes > PACK_BYTES:
            counter[stem] = counter.get(stem, 1) + 1
            name = f"img/{stem}-{counter[stem]}.json"
        sizes[name] = sizes.get(name, 0) + nbytes
        return name

    def add(rec: dict, jpeg: bytes, group: str):
        url = "data:image/jpeg;base64," + base64.b64encode(jpeg).decode()
        rec["pack"] = pack_for(rec["vol"], group, len(url))
        packs.setdefault(rec["pack"], {})[rec["id"]] = url
        pages.append(rec)

    for vol in manifest.volumes:
        doc = pymupdf.open(str(vol.interior))
        n = len(doc)
        if not n:
            raise ValueError(f"{vol.interior}: no pages")
        first = doc[0].rect
        parts = _parts(vol, doc)
        cover = pymupdf.open(str(vol.cover)) if vol.cover else None
        panels = cover_panels(cover, (first.width, first.height), vol.spine) if cover else {}

        def slot(name: str, number: int | None):
            if name not in panels or cover is None:
                return
            i, clip = panels[name]
            add({"id": f"{vol.key}-{name}", "vol": vol.key, "page": number, "slot": name,
                 "label": SLOT_LABELS[name], "part": "Cover", "entry": vol.cover.name if vol.cover else "",
                 "graphic": True, "blank": False, "w": round(clip.width, 1), "h": round(clip.height, 1),
                 "sig": f"cover|{name}"}, _jpeg(cover[i], manifest.width, clip, quality), "cover")

        slot("front", None)
        slot("inside-front", 0)
        for i in range(n):
            page = doc[i]
            num = i + 1
            part = _part_of(parts, num)
            text = page.get_text().strip()
            images = len(page.get_images())
            drawings = len(page.get_drawings())
            add({"id": f"{vol.key}-{num:03d}", "vol": vol.key, "page": num, "slot": None, "label": f"p. {num}",
                 "part": part.name if part else "", "entry": part.entry if part else "",
                 "graphic": bool(images or drawings >= GRAPHIC_DRAWINGS),
                 "blank": not text and not images and drawings <= 2,
                 "w": round(page.rect.width, 1), "h": round(page.rect.height, 1), "sig": _sig(page)},
                _jpeg(page, manifest.width, None, quality), part.name if part else "")
        slot("inside-back", n + 1 if n % 2 == 0 else n + 2)   # it faces the last verso; an odd book ends on a blank
        slot("back", None)

    for name, imgs in packs.items():
        (out / name).write_text(json.dumps(imgs, separators=(",", ":")))
    (out / "pages.json").write_text(json.dumps(pages, indent=0, ensure_ascii=False))
    config = {"title": manifest.title, "intro": manifest.intro, "kinds": manifest.kinds,
              "volumes": [{"key": v.key, "label": v.label} for v in manifest.volumes]}
    html = (Path(__file__).with_name("punchlist.html")).read_text()
    blob = json.dumps(config, ensure_ascii=False).replace("</", "<\\/")
    html = html.replace("/*CONFIG*/{}", blob, 1).replace("<title>Figure punch list</title>",
                                                         f"<title>{_esc(manifest.title)}</title>", 1)
    (out / "index.html").write_text(html)
    return {"out": out, "pages": len(pages), "packs": sorted(packs),
            "covers": sum(1 for p in pages if p["slot"]), "graphic": sum(1 for p in pages if p["graphic"])}


def _esc(s: str) -> str:
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def remap(old: list[dict], new: list[dict]) -> list[tuple[str, str | None]]:
    """Each old id whose page is now under another id (or gone: None), matched by volume and text, in old order. A text
    two pages share is matched in order."""
    by_sig: dict[tuple[str, str], list[str]] = {}
    for p in new:
        by_sig.setdefault((p["vol"], p.get("sig", "")), []).append(p["id"])
    changed = []
    for p in old:
        ids = by_sig.get((p["vol"], p.get("sig", "")))
        now = ids.pop(0) if ids else None
        if now != p["id"]:
            changed.append((p["id"], now))
    return changed
