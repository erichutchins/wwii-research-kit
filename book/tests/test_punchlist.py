"""The punch list: every page and the cover's four panels in the order the book opens, parts from the outline or the
manifest, image packs that hold every page, and the ids that moved between two builds."""
import json

import pymupdf
from wwiibook import punchlist

W, H = 621.0, 810.0        # a Blurb magazine page with its bleed


def _interior(path, n, toc=True, extra=None):
    doc = pymupdf.open()
    for i in range(1, n + 1):
        page = doc.new_page(width=W, height=H)
        page.insert_text((72, 72), "RUNNING HEAD")
        page.insert_text((72, 120), extra.get(i, f"The text of page {i}") if extra else f"The text of page {i}")
        if i == 3:
            for k in range(25):                     # a map's worth of paths
                page.draw_line((100, 200 + k * 4), (400, 200 + k * 4))
    if toc:
        doc.set_toc([[1, "The opening", 1], [1, "Part one", 3]])
    doc.save(str(path))
    return path


def _cover(path, spine=27.0):
    doc = pymupdf.open()
    for words in (("back", "front"), ("inside front", "inside back")):
        page = doc.new_page(width=2 * W + spine, height=H)
        page.insert_text((72, 72), words[0])
        page.insert_text((W + spine + 72, 72), words[1])
    doc.save(str(path))
    return path


def test_pages_and_cover_in_reading_order(tmp_path):
    m = punchlist.load(_interior(tmp_path / "book.pdf", 6))
    m.volumes[0].cover = _cover(tmp_path / "cover.pdf")
    r = punchlist.build(m, tmp_path / "out")
    pages = json.loads((tmp_path / "out" / "pages.json").read_text())
    assert [p["id"] for p in pages] == ["book-front", "book-inside-front", "book-001", "book-002", "book-003",
                                        "book-004", "book-005", "book-006", "book-inside-back", "book-back"]
    by = {p["id"]: p for p in pages}
    assert by["book-inside-front"]["page"] == 0          # faces page 1
    assert by["book-inside-back"]["page"] == 7           # faces page 6, the last verso
    assert by["book-front"]["page"] is None and by["book-back"]["page"] is None
    assert by["book-001"]["part"] == "The opening" and by["book-004"]["part"] == "Part one"
    assert by["book-003"]["graphic"] and not by["book-002"]["graphic"]
    assert r["covers"] == 4 and r["pages"] == 10
    for p in pages:                                      # every page's image is in the pack it names
        assert json.loads((tmp_path / "out" / p["pack"]).read_text())[p["id"]].startswith("data:image/jpeg;base64,")
    html = (tmp_path / "out" / "index.html").read_text()
    assert "<title>Figure punch list</title>" in html and '"key": "book"' in html


def test_cover_panels_split_at_the_spine(tmp_path):
    cover = pymupdf.open(str(_cover(tmp_path / "cover.pdf", spine=9)))
    panels = punchlist.cover_panels(cover, (W, H))
    i, front = panels["front"]
    assert i == 0 and abs(front.x0 - (W + 9)) < 0.01 and abs(front.width - W) < 0.01
    i, inside = panels["inside-front"]
    assert i == 1 and inside.x0 == 0 and abs(inside.width - W) < 0.01
    assert "inside front" in cover[1].get_textbox(inside)
    assert "front" in cover[0].get_textbox(front) and "back" not in cover[0].get_textbox(front)


def test_odd_book_ends_on_a_blank_before_the_inside_back(tmp_path):
    m = punchlist.load(_interior(tmp_path / "book.pdf", 5, toc=False))
    m.volumes[0].cover = _cover(tmp_path / "cover.pdf")
    punchlist.build(m, tmp_path / "out")
    pages = json.loads((tmp_path / "out" / "pages.json").read_text())
    assert {p["id"]: p["page"] for p in pages}["book-inside-back"] == 7
    assert all(p["part"] == "" for p in pages if not p["slot"])


def test_manifest_volumes_parts_and_words(tmp_path):
    _interior(tmp_path / "one.pdf", 4, toc=False)
    _interior(tmp_path / "two.pdf", 2, toc=False)
    (tmp_path / "punchlist.yml").write_text(
        "title: Proof review & notes\nkinds: [Map, Photo]\nwidth: 200\nvolumes:\n"
        "  - {key: One, label: Volume one, interior: one.pdf,\n"
        "     parts: [{name: Front, first: 1, entry: opening.typ}, {name: Body, first: 3}]}\n"
        "  - {key: two, interior: two.pdf}\n")
    m = punchlist.load(tmp_path / "punchlist.yml")
    assert [v.key for v in m.volumes] == ["one", "two"] and m.kinds == ["Map", "Photo"]
    punchlist.build(m, tmp_path / "out")
    pages = json.loads((tmp_path / "out" / "pages.json").read_text())
    by = {p["id"]: p for p in pages}
    assert by["one-002"]["entry"] == "opening.typ" and by["one-003"]["part"] == "Body"
    assert "two-002" in by and not any(p["slot"] for p in pages)
    html = (tmp_path / "out" / "index.html").read_text()
    assert "<title>Proof review &amp; notes</title>" in html and '"label": "Volume one"' in html


def test_remap_follows_a_page_that_moved(tmp_path):
    a = punchlist.build(punchlist.load(_interior(tmp_path / "a.pdf", 4, toc=False)), tmp_path / "a")["out"]
    old = json.loads((a / "pages.json").read_text())
    text = {1: "The text of page 1", 2: "A new page", 3: "The text of page 2", 4: "The text of page 3",
            5: "The text of page 4"}
    b = punchlist.build(punchlist.load(_interior(tmp_path / "b.pdf", 5, toc=False, extra=text)), tmp_path / "b")["out"]
    new = json.loads((b / "pages.json").read_text())
    assert punchlist.remap(old, new) == [("book-002", "book-003"), ("book-003", "book-004"), ("book-004", "book-005")]
