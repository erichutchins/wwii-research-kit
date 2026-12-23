"""wwii-book: build a book; fetch one archive page by its citation.

  wwii-book build examples/morning-report/book.typ [-o out.pdf] [--refresh] [--input first-page=17]
  wwii-book proof examples/morning-report/book.typ [--ppi 110]     its pages as PNGs in proof/, for review
  wwii-book preflight book.pdf [--preset blurb-magazine]          size, count, fonts, images, boxes, ink, PDF/X
  wwii-book press book.pdf [-o book-press.pdf] [--profile x.icc]  a PDF/X-3:2002 copy for the printer
  wwii-book fetch rg64-469722323/p0712
  wwii-book atlas la-haye-du-puits [--reconstruct] [--qgis]
  wwii-book softproof blurb.icc [proof/page-01.png ...]           the palette (and pages) as the press will print them
  wwii-book punchlist book.pdf [--cover cover.pdf] [-o punchlist/]  a review page: every page, notes pinned to figures
  wwii-book specimen [--no-build] [-o examples/examples.pdf]       every example book bound as one PDF
"""
import argparse
import sys

from . import nara
from .build import build, proof
from .cite import parse


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="wwii-book", description=__doc__.split("\n\n")[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    b = sub.add_parser("build", help="prepare a book's requests and compile it")
    b.add_argument("book")
    b.add_argument("-o", "--output")
    b.add_argument("--refresh", action="store_true", help="prepare every request again")
    b.add_argument("--input", action="append", default=[], metavar="KEY=VALUE",
                   help="a Typst sys.inputs value (first-page=N: the part starts on the volume's page N)")
    pr = sub.add_parser("proof", help="build, then render every page to proof/page-NN.png for review")
    pr.add_argument("book")
    pr.add_argument("--ppi", type=int, default=110)
    pr.add_argument("--input", action="append", default=[], metavar="KEY=VALUE", help="as for build")
    pf = sub.add_parser("preflight", help="check a finished PDF against its printer's specifications")
    pf.add_argument("pdf")
    pf.add_argument("--preset", default="blurb-magazine")
    ps = sub.add_parser("press", help="write a PDF/X-3:2002 copy of a built book for the printer")
    ps.add_argument("pdf")
    ps.add_argument("-o", "--output", help="default: <book>-press.pdf beside it")
    ps.add_argument("--profile", help="the CMYK output profile (default: $WWII_OUTPUT_PROFILE, else Ghostscript's SWOP)")
    ps.add_argument("--title", help="the document title (default: the PDF's own, else its file name)")
    f = sub.add_parser("fetch", help="download a page into the scan cache and print its path")
    f.add_argument("cite", nargs="+")
    at = sub.add_parser("atlas", help="reconstruct an atlas extent's period network and draw its pair of views")
    at.add_argument("extent", help="a name under book/atlas/, or a path to an extent.yml")
    at.add_argument("--reconstruct", action="store_true", help="rebuild the network even if it exists")
    at.add_argument("--qgis", action="store_true", help="also write the GeoPackage and DEM for QGIS")
    sp = sub.add_parser("softproof", help="the palette, and any page PNGs, as a press's ICC profile will print them")
    sp.add_argument("profile", help="the printer's ICC profile")
    sp.add_argument("pages", nargs="*", help="page PNGs (from proof/) to render as they would print")
    pl = sub.add_parser("punchlist", help="a review page for a book's proofs: every page, notes pinned to its figures")
    pl.add_argument("source", help="a proof PDF, or a punchlist.yml of volumes (punchlist.py says what it holds)")
    pl.add_argument("--cover", help="the cover PDF, with a proof PDF (a manifest names each volume's)")
    pl.add_argument("--spine", type=float, help="the cover's spine in points (default: the cover less two pages)")
    pl.add_argument("--title", help="the page's title")
    pl.add_argument("-o", "--output", default="punchlist", help="the folder to write (default: punchlist/)")
    pl.add_argument("--remap", metavar="OLD_PAGES_JSON",
                    help="list the ids whose page moved since this older pages.json, after building")
    sm = sub.add_parser("specimen", help="build every example book and bind them as one PDF, examples/examples.pdf")
    sm.add_argument("--no-build", action="store_true", help="bind the examples' PDFs as they are")
    sm.add_argument("-o", "--output", help="the PDF to write (default: examples/examples.pdf)")
    a = ap.parse_args(argv)

    if a.cmd == "specimen":
        from pathlib import Path

        from .specimen import specimen
        r = specimen(Path(a.output) if a.output else None, do_build=not a.no_build)
        print(f"{r['pdf']}: {r['examples']} examples, {r['pages']} pages")
        for name, keys in r["failed"].items():
            print(f"  {name}: not prepared, drawn as a placeholder (do not publish this PDF): {', '.join(keys)}", file=sys.stderr)
        return 0

    if a.cmd == "punchlist":
        return _punchlist(a)

    if a.cmd == "softproof":
        from pathlib import Path

        from .softproof import report
        print(report(a.profile, [Path(p) for p in a.pages]))
        return 0

    if a.cmd == "atlas":
        return _atlas(a)

    if a.cmd == "preflight":
        from .preflight import check
        rep = check(a.pdf, a.preset)
        print(f"{rep.pdf}: {rep.pages} pages, {len(rep.problems)} problems, {len(rep.warnings)} warnings")
        for name, found in rep.checks:
            print(f"  {name}: {found}")
        for p in rep.problems:
            print("  problem:", p)
        for w in rep.warnings:
            print("  warning:", w)
        return 0 if rep.ok else 1

    if a.cmd == "press":
        from pathlib import Path

        from .press import pdfx
        src = Path(a.pdf)
        out = Path(a.output) if a.output else src.with_name(src.stem + "-press.pdf")
        r = pdfx(src, out, a.profile, a.title)
        print(f"{r['pdf']}: PDF/X-3:2002, output intent {r['condition']} ({r['profile']}); {r['black']} RGB blacks "
              f"made black ink, {r['groups']} groups and {r['links']} links dropped")
        return 0

    if a.cmd == "fetch":
        for c in a.cite:
            print(nara.page_image(parse(c)))
        return 0

    inputs = dict(kv.split("=", 1) for kv in a.input)
    r = build(a.book, getattr(a, "output", None), refresh=getattr(a, "refresh", False), inputs=inputs)
    print(f"{r.pdf}: {len(r.prepared)} prepared, {len(r.reused)} reused, {len(r.failed)} failed")
    for key, err in r.failed:
        print(f"  failed {key}: {err}", file=sys.stderr)
    for w in r.warnings:
        print(f"  warning: {w.get('message', w)}", file=sys.stderr)
    if a.cmd == "proof":
        for p in proof(a.book, a.ppi, inputs):
            print(p)
    return 1 if r.failed else 0


def _punchlist(a) -> int:
    import json
    from pathlib import Path

    from . import punchlist
    m = punchlist.load(a.source)
    if a.cover or a.spine is not None:
        if len(m.volumes) != 1:
            print("--cover and --spine are for one proof PDF; a manifest names each volume's", file=sys.stderr)
            return 2
        if a.cover:
            m.volumes[0].cover = Path(a.cover)
        m.volumes[0].spine = a.spine
    if a.title:
        m.title = a.title
    old = json.loads(Path(a.remap).read_text()) if a.remap else None   # read first: the build may overwrite it
    r = punchlist.build(m, a.output)
    print(f"{r['out']}: {r['pages']} pages ({r['covers']} cover panels, {r['graphic']} with figures), "
          f"{len(r['packs'])} image packs")
    if old is not None:
        new = json.loads((Path(a.output) / "pages.json").read_text())
        moved = punchlist.remap(old, new)
        for was, now in moved:
            print(f"  {was} -> {now or 'gone'}")
        print(f"  {len(moved)} ids changed")
    return 0


def _atlas(a) -> int:
    import json

    from .atlas import oblique, panorama, qgis, reconstruct
    from .atlas.extent import Extent
    ex = Extent.load(a.extent)
    networked = bool(ex.sources)          # an extent with a period map; the mission and the section need none
    if networked and (a.reconstruct or not (ex.infrastructure / "manifest.json").exists()):
        m = reconstruct.build(ex)
        print(f"{ex.infrastructure}: {json.dumps(m['counts'])}")
    ex.build.mkdir(parents=True, exist_ok=True)
    from .atlas import sheetview
    views = ((("panorama", lambda: panorama.panorama(ex)), ("oblique", lambda: oblique.oblique(ex)),
              ("sheet", lambda: sheetview.sheet_view(ex))) if networked else ())
    if networked and str(ex.sources.get("period_map", "scan50")) == "none":
        views = views[:2]                 # no sheet to show
    if ex.inset:
        from .atlas import inset
        views += (("inset", lambda: inset.inset(ex)),)
    if ex.air:
        from .atlas import air
        views += (("air", lambda: air.air_map(ex)),)
    if ex.mission:
        from .atlas import mission
        views += (("mission", lambda: mission.mission_map(ex, part="map")),
                  ("fight", lambda: mission.mission_map(ex, part="fight")))
    if ex.sightline:
        from .atlas import sightline
        views += (("sightline", lambda: sightline.sightline(ex)),)
    for name, draw in views:
        svg, notes = draw()
        (ex.build / f"{name}.svg").write_text(svg)
        (ex.build / f"{name}.json").write_text(json.dumps(notes, indent=1, ensure_ascii=False))
        print(ex.build / f"{name}.svg")
    if a.qgis:
        print(json.dumps(qgis.export(ex), indent=1))
    return 0


if __name__ == "__main__":
    sys.exit(main())
