# /// script
# requires-python = ">=3.11"
# dependencies = ["ephem", "pyyaml"]
# ///
"""Work out the sky of each attack: writes <name>/night.js from <name>/night.yml.

  uv run visualizations/tools/night.py te-04

night.yml has a line for each attack, its key the same as in positions.js:
  bang5: {lat: "20:58", lon: "117:59", gmt: "1944-05-03 17:32:00"}     # degrees:minutes; south and west are negative

It gives the sidereal time (which turns the stars), and the moon, sun and planets as [altitude, azimuth] in degrees, the
moon's with refraction. It prints them, with how much of the moon was lit: read them against what the reports say of the light.
"""

from __future__ import annotations

import json
import math
import pathlib
import sys

import ephem
import yaml

ROOT = pathlib.Path(__file__).resolve().parent.parent


def deg(x: float, n: int = 1) -> float:
    return round(math.degrees(x), n)


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    folder = ROOT / sys.argv[1]
    night = {}
    for key, at in yaml.safe_load((folder / "night.yml").read_text()).items():
        o = ephem.Observer()
        o.lat, o.lon, o.date, o.pressure = at["lat"], at["lon"], at["gmt"].replace("-", "/"), 0
        sun = ephem.Sun(o)
        seen = o.copy()
        seen.pressure = 1010  # the air lifts a low moon; it is drawn where it was seen
        moon = ephem.Moon(seen)
        planets = []
        for name in ("Mercury", "Venus", "Mars", "Jupiter", "Saturn"):
            p = getattr(ephem, name)(o)
            if p.alt > 0:
                planets.append([name, deg(p.alt), deg(p.az), round(p.mag, 1)])
        night[key] = {
            "lst": deg(o.sidereal_time(), 2),
            "lat": deg(o.lat, 3),
            "moon": [deg(moon.alt, 2), deg(moon.az)],
            "sun": [deg(sun.alt), deg(sun.az)],
            "planets": planets,
        }
        print(f"{key}: moon {night[key]['moon']}, {moon.phase:.0f}% lit; sun {night[key]['sun']}; {planets}")
    (folder / "night.js").write_text(
        "// Each attack's sidereal time and latitude, and the moon, sun and planets as [altitude, azimuth]. Made by\n"
        f"// tools/night.py from night.yml.\nconst NIGHT = {json.dumps(night)};\n"
    )


if __name__ == "__main__":
    main()
