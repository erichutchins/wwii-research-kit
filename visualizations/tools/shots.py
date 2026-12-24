# /// script
# requires-python = ">=3.11"
# dependencies = ["playwright", "pillow"]
# ///
"""Look at a visualization: pictures of its beats, views and phone layout, and any error it reports.

  uv run visualizations/tools/shots.py te-04                  # every beat, at 15, 60 and 95 per cent
  uv run visualizations/tools/shots.py te-04 --beats 8,9 --at .2,.5
  uv run visualizations/tools/shots.py te-04 --view over      # over | boat | target | sky, for every beat
  uv run visualizations/tools/shots.py te-04 --phone          # the whole page at 390 and 360 wide; fails if it overflows
  uv run visualizations/tools/shots.py te-04 --speed          # frames a second in a real window. Only on a machine with a GPU

Pictures and contact sheets go to visualizations/out/<name>/ (git-ignored). Works with this machine's Chrome or with a cloud
session's own Chromium, which draws in software: slow, but the same picture.
"""

from __future__ import annotations

import argparse
import functools
import http.server
import json
import pathlib
import sys
import threading

from PIL import Image
from playwright.sync_api import Browser, Page, Playwright, sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
CLOUD = pathlib.Path("/opt/pw-browsers/chromium")


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args: object) -> None:
        pass


def serve(folder: pathlib.Path) -> str:
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(folder)))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{s.server_address[1]}"


def browser(p: Playwright, window: bool = False, software: bool = False) -> Browser:
    soft = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
    if CLOUD.exists():
        return p.chromium.launch(executable_path=str(CLOUD), args=soft)
    gpu = ["--use-angle=metal"] if sys.platform == "darwin" else []
    return p.chromium.launch(
        channel="chrome", headless=not window, args=soft if software else [*gpu, "--enable-gpu", "--ignore-gpu-blocklist"]
    )


def load(b: Browser, url: str, w: int, h: int, scale: float, log: list[str]) -> Page:
    pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=scale)
    pg.on("pageerror", lambda e: log.append(f"error: {e}"))
    pg.on("console", lambda m: log.append(f"{m.type}: {m.text[:600]}") if m.type in ("error", "warning") and "favicon" not in m.text + str(m.location) and "GPU stall" not in m.text else None)
    pg.goto(url)
    try:
        pg.wait_for_selector("#stage[data-ready]", timeout=240000)
    except Exception:
        sys.exit("The page did not start.\n" + "\n".join(log))
    pg.evaluate("() => { __viz.api.begin(); __viz.shot(0); }")
    pg.wait_for_timeout(900)  # the title fades
    return pg


def sheets(files: list[pathlib.Path], out: pathlib.Path, across: int, width: int) -> None:
    for old in out.glob("sheet*.png"):
        old.unlink()
    for k in range(0, len(files), across * 3):
        ims = [Image.open(f).convert("RGB") for f in files[k : k + across * 3]]
        ims = [i.resize((width, round(i.height * width / i.width))) for i in ims]
        h = max(i.height for i in ims)
        s = Image.new("RGB", (width * across, h * ((len(ims) + across - 1) // across)))
        for j, i in enumerate(ims):
            s.paste(i, (j % across * width, j // across * h))
        f = out / f"sheet{k // (across * 3)}.png"
        s.save(f)
        print(f)


def main() -> None:
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("name")
    a.add_argument("--beats", default="all")
    a.add_argument("--at", default=".15,.6,.95")
    a.add_argument("--view", default="directed", choices=["directed", "over", "boat", "raft", "target", "sky"])
    a.add_argument("--phone", action="store_true")
    a.add_argument("--speed", action="store_true")
    a.add_argument("--software", action="store_true", help="draw without the GPU, as a cloud session does")
    a.add_argument("--size", default="1280x900")
    o = a.parse_args()
    if not (ROOT / o.name / "index.html").exists():
        sys.exit(f"visualizations/{o.name}/index.html is not there")
    out = ROOT / "out" / o.name
    out.mkdir(parents=True, exist_ok=True)
    url, log, bad = f"{serve(ROOT.parent)}/visualizations/{o.name}/index.html", [], 0
    with sync_playwright() as p:
        b = browser(p, window=o.speed, software=o.software)
        if o.speed:
            pg = load(b, url, 1440, 900, 2, log)
            pg.evaluate("() => { __viz.api.F = 0; __viz.api.playing = true; }")
            pg.bring_to_front()
            for _ in range(int(pg.evaluate("BEATS.total") // 10) + 1):
                pg.evaluate("__viz.times.length = 0")
                pg.wait_for_timeout(10000)
                print(json.dumps(pg.evaluate("(() => { const t = __viz.times.slice().sort((a, b) => a - b), n = t.length; return { at: Math.round(__viz.api.F), camera: beatAt(__viz.api.F).cam || 'card', fps: n ? Math.round(n / t.reduce((a, b) => a + b, 0)) : 0, slowest20thMs: n ? Math.round(t[Math.floor(n * .95)] * 1000) : 0, quality: +__viz.api.quality.toFixed(2) }; })()")), flush=True)
        elif o.phone:
            for w in (390, 360):
                pg = load(b, url, w, 844, 2, log)
                over = pg.evaluate("document.documentElement.scrollWidth - innerWidth")
                small = pg.evaluate("[...document.querySelectorAll('button')].filter(e => !e.hidden && e.offsetHeight && e.offsetHeight < 44).map(e => e.textContent)")
                pg.screenshot(path=out / f"phone{w}.png", full_page=True)
                print(out / f"phone{w}.png", "overflow", over, "buttons under 44 px", small)
                bad += over > 0 or bool(small)
        else:
            w, h = (int(v) for v in o.size.split("x"))
            pg, files = load(b, url, w, h, 1, log), []
            for i, cam, f0, dur in pg.evaluate("BEATS.map((b, i) => [i, b.cam || 'card', b.f0, b.dur])"):
                if o.beats != "all" and str(i) not in o.beats.split(",") or cam == "card" and o.view != "directed":
                    continue
                for q in [0.5] if cam == "card" else [float(v) for v in o.at.split(",")]:
                    # twice: the first draw may still be building what the second one shows
                    r = pg.evaluate("([f, m]) => { __viz.shot(f, m); return __viz.shot(f, m); }", [f0 + dur * q, o.view])
                    f = out / f"{o.view}-{i:02d}-{round(q * 100):02d}.png"
                    pg.locator("#stage").screenshot(path=f)
                    files.append(f)
                    print(f.name, cam, json.dumps(r), flush=True)
            sheets(files, out, 3, 700)
        b.close()
    print("\n".join(dict.fromkeys(log)) or "no errors")
    sys.exit(1 if log or bad else 0)


if __name__ == "__main__":
    main()
