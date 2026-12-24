# /// script
# requires-python = ">=3.11"
# dependencies = ["playwright", "pillow"]
# ///
"""The picture an engagement's page shows above its map: visualizations/<name>/poster.jpg, from visualizations/index.json.

  uv run visualizations/tools/poster.py            # every one in the list
  uv run visualizations/tools/poster.py ugs-72     # one

index.json names, for each engagement (records/engagements/<id>/), the visualization's folder, the words on its button,
and the beat the picture is taken from. The captions, the names and the small chart are left out of the picture.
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
        pg = shots.load(b, f"{shots.serve(shots.ROOT.parent)}/visualizations/{name}/index.html", 1600, 1000, 1, log)
        pg.add_style_tag(content="#stage{height:680px!important}#stage>:not(#c){display:none!important}#caption{display:none!important}")
        pg.wait_for_timeout(400)
        pg.evaluate("([i, q]) => { const b = BEATS[i]; __viz.shot(b.f0 + b.dur * q); __viz.shot(b.f0 + b.dur * q); }", [v["beat"], v["at"]])
        out = shots.ROOT / name / "poster.jpg"
        Image.open(io.BytesIO(pg.locator("#stage").screenshot())).convert("RGB").save(out, quality=82, optimize=True, progressive=True)
        print(out, out.stat().st_size // 1024, "KB;", round(pg.evaluate("BEATS.total")), "seconds")
        pg.close()
    b.close()
print("\n".join(dict.fromkeys(log)) or "no errors")
