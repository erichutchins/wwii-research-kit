# /// script
# requires-python = ">=3.11"
# dependencies = ["playwright", "pillow"]
# ///
"""The picture an engagement's page shows above its map: visualizations/<name>/poster.jpg, from visualizations/index.json.

  uv run visualizations/tools/poster.py            # every one in the list
  uv run visualizations/tools/poster.py ugs-72     # one

index.json names, for each engagement (records/engagements/<id>/), the visualization's folder, the words on its button,
and the beat the picture is taken from (or, for a page with its own clock, as haynsworth/, the second and the view). The captions, the names and the small chart are left out of the picture.
"""

import io
import json
import sys

import shots
from PIL import Image
from playwright.sync_api import sync_playwright

want = {v["page"]: v for v in json.loads((shots.ROOT / "index.json").read_text()).values() if len(sys.argv) < 2 or v["page"] in sys.argv[1:]}
log: list[str] = []
with sync_playwright() as p:
    b = shots.browser(p)
    for name, v in want.items():
        url = f"{shots.serve(shots.ROOT.parent)}/visualizations/{name}/index.html"
        if "seconds" in v:  # a page with its own clock
            pg = b.new_page(viewport={"width": 1600, "height": 1000})
            pg.on("pageerror", lambda e: log.append(f"error: {e}"))
            pg.goto(url)
            pg.wait_for_selector("#stage[data-ready]", timeout=240000)
        else:
            pg = shots.load(b, url, 1600, 1000, 1, log)
        pg.add_style_tag(content="#stage{height:680px!important}#stage>:not(#c){display:none!important}#caption{display:none!important}")
        pg.wait_for_timeout(400)
        if "seconds" in v:
            pg.evaluate("([t, view]) => { __shot(t, view, false); __shot(t, view, false); }", [v["seconds"], v["view"]])
        else:
            pg.evaluate("([i, q]) => { const b = BEATS[i]; __viz.shot(b.f0 + b.dur * q); __viz.shot(b.f0 + b.dur * q); }", [v["beat"], v["at"]])
        out = shots.ROOT / name / "poster.jpg"
        Image.open(io.BytesIO(pg.locator("#stage").screenshot())).convert("RGB").save(out, quality=82, optimize=True, progressive=True)
        print(out, out.stat().st_size // 1024, "KB")
        pg.close()
    b.close()
print("\n".join(dict.fromkeys(log)) or "no errors")
