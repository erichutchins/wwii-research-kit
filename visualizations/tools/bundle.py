# /// script
# requires-python = ">=3.11"
# dependencies = []
# ///
"""Put a visualization and the engine it uses in one folder that works anywhere: visualizations/dist/<name>/.

  uv run visualizations/tools/bundle.py te-04

The page in its own folder reaches ../engine/. The copy has engine/ and the submarine's model inside it, so the folder can be opened, moved or hosted
whole. dist/ is git-ignored. Putting it anywhere public needs the owner's word first.
"""

import base64
import pathlib
import re
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
name = sys.argv[1] if len(sys.argv) == 2 else sys.exit(__doc__)
src, out = ROOT / name, ROOT / "dist" / name
html = (src / "index.html").read_text()
html = re.sub(r'<nav class="back".*?</nav>\n', "", html, flags=re.S)  # the way back is to the site, which a copy alone isn't on
shutil.rmtree(out, ignore_errors=True)
for ref in re.findall(r'(?:src|href)="((?:\.\./engine/)?[\w./-]+\.(?:js|css))"', html):
    to = out / ref.removeprefix("../")
    to.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy(src / ref, to)
shutil.copy(ROOT / "engine/vendor/LICENSE", out / "engine/vendor/LICENSE")
model = base64.b64encode((ROOT.parent / "records/models/ss-balao.glb").read_bytes()).decode()
(out / "engine/submarine.js").write_text(
    "// The Balao-class model (records/models/ss-balao.glb, CC BY 4.0, WWII unit records), as text.\n"
    f"const BALAO = '{model}';\n"
)
html = html.replace('"../engine/', '"engine/').replace(
    '<script src="engine/maths.js">', '<script src="engine/submarine.js"></script>\n<script src="engine/maths.js">', 1
)
(out / "index.html").write_text(html)
files = [f for f in out.rglob("*") if f.is_file()]
print(f"{out}: {len(files)} files, {sum(f.stat().st_size for f in files) / 1e6:.1f} MB")
