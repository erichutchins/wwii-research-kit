"""The Allies' own wartime sheets (1:50,000 and 1:100,000) as an atlas's period map, where IGN's 1950 series doesn't
reach, or as a second, wartime check on IGN's roads where it does.

The British War Office's GSGS series, many reprinted by the US Army Map Service, cover North Africa, Sicily, Italy,
France and Germany. The units' reports give positions on their grids ("J 775914 Sheet 6, 1:50,000 Br N.W.A. Grid"),
so the sheet is the map the unit itself worked from. Scans come from the libraries that hold them (the University of
Texas's PCL Map Collection for Tunisia), cached under <cache>/maps/<library>/<series>/ and never edited.

A sheet is placed by its own military grid, drawn on it in one colour (purple for the North-West Africa grid): the
grid's lines are found on the scan, numbered from the sheet's margin labels (one easting and one northing a sheet,
read by eye and kept in atlas/sheets/<series>.yml), and every crossing becomes a control point, its grid
coordinates turned into latitude and longitude through the grid's own projection (as the kit's tools/grid_ref.py
defines it). A second-order polynomial each way, fitted to some hundreds of crossings, maps a pixel to a position.

Where a sheet's drawing sits off its own grid (France 1:100,000, GSGS 4249: its roads lie a steady hundred metres or
so from today's), the offset is measured against OpenStreetMap's roads (`offset`, below) and kept with the sheet
(`offset_m`), so the sheet is moved onto the ground and the move is on record.
"""
import json
import math
from dataclasses import dataclass
from functools import cached_property
from pathlib import Path

import numpy as np
import yaml
from PIL import Image
from pyproj import Transformer
from scipy import ndimage, signal

from .. import paths

Image.MAX_IMAGE_PIXELS = None
SHEETS = paths.PACKAGE.parents[1] / "atlas" / "sheets"

# the grids, as the kit's tools/grid_ref.py defines them (no datum shift: the kit places references the same way)
GRIDS = {
    "nwa": "+proj=lcc +lat_1=34 +lat_0=34 +lon_0=0 +k_0=0.9994 +x_0=1000000 +y_0=500000 "
           "+a=6378249.2 +rf=293.4660213 +units=m +no_defs",
    # South Italy Zone, as printed on GSGS 4229 (Lambert, Bessel, origin 39 30 N 14 E of Greenwich, 700 km E, 600 km N)
    "italy-s": "+proj=lcc +lat_1=39.5 +lat_0=39.5 +lon_0=14 +k_0=0.99906 +x_0=700000 +y_0=600000 "
               "+ellps=bessel +units=m +no_defs",
    # Lambert Zone I (Nord), as printed on GSGS 4249 (Clarke 1880, origin 55 grad N on the Paris meridian, 600 km E,
    # 200 km N): the sheets' corners, given in degrees from Greenwich, fall on it within the labels' kilometre
    "lambert1": "+proj=lcc +lat_1=49.5 +lat_0=49.5 +lon_0=2.33722917 +k_0=0.99987734 +x_0=600000 +y_0=200000 "
                "+a=6378249.2 +rf=293.4660213 +units=m +no_defs",
}
INKS = {
    # the grid's own colour on the scan
    # purple to lavender, as the printings and scans vary: blue over green, red over green, blue a little over red
    "purple": lambda r, g, b: (b - g > 25) & (r - g > 8) & (b - r > 0) & (b - r < 70),
    # blue: the grid's thin lines, bluish and darker than what is round them, so a line over the sea's lighter blue
    # fill counts and the fill doesn't
    "blue": lambda r, g, b: (b - r > 15) & (b >= g) & (_darker((r + g + b) / 3, 11) > 12),
    # black: thin dark grey strokes (GSGS 4249's 1 km Lambert lines; its magenta lines are the 1947 UTM grid)
    "black": lambda r, g, b: ((_darker((r + g + b) / 3, 7) > 35) & ((r + g + b) / 3 < 140)
                              & (np.maximum(np.maximum(r, g), b) - np.minimum(np.minimum(r, g), b) < 45)),
}
# the roads' colour, where a series doesn't print them red (`roads:` in atlas/sheets/<series>.yml)
ROAD_INKS = {
    "red": lambda r, g, b: (r > 140) & (r - g > 60) & (r - b > 60),
    "magenta": lambda r, g, b: (r > 120) & (r - g > 60) & (b - g > 20),
}


@dataclass
class SheetDef:
    series: str
    number: str
    name: str
    file: Path
    url: str
    grid: str
    ink: str
    east0_km: float           # the first labelled easting line (the sheet's west margin label)
    north0_km: float          # the first labelled northing line (the north margin label)
    edition: str
    frame: tuple | None = None    # the sheet's printed frame, west, south, east, north (degrees), where known
    body: tuple = (0.05, 0.09, 0.86, 0.86)   # where on the scan to look for the grid: left, top, right, bottom
    # a frame drawn as a rectangle on the sheet's grid (GSGS 4249): two opposite corners as printed, lon/lat degrees
    corners: tuple | None = None
    offset_m: tuple = (0.0, 0.0)  # east, north: how far the drawing is moved onto the ground (measured; see `offset`)


def series(name: str) -> dict:
    return yaml.safe_load((SHEETS / f"{name}.yml").read_text())


def sheet(series_name: str, number: str) -> SheetDef:
    d = series(series_name)
    s = d["sheets"][str(number)]
    return SheetDef(series=series_name, number=str(number), name=s["name"],
                    file=paths.cache() / d["cache"] / s["file"], url=d["url"].format(file=s.get("remote", s["file"])),
                    grid=d["grid"], ink=d["ink"], east0_km=float(s["east0_km"]), north0_km=float(s["north0_km"]),
                    edition=str(s.get("edition") or d.get("edition", "")),
                    frame=tuple(float(v) for v in s["frame"]) if s.get("frame") else None,
                    body=tuple(float(v) for v in s.get("body") or d.get("body", (0.05, 0.09, 0.86, 0.86))),
                    corners=tuple(tuple(float(v) for v in c) for c in s["corners"]) if s.get("corners") else None,
                    offset_m=tuple(float(v) for v in s.get("offset_m", (0, 0))))


def fetch(sd: SheetDef) -> Path:
    if not sd.file.exists():
        from .sources import _get, _note
        sd.file.parent.mkdir(parents=True, exist_ok=True)
        sd.file.write_bytes(_get(sd.url, 600))
        _note(sd.file, sd.url, f"{sd.series} sheet {sd.number}, {sd.name}")
    return sd.file


def _lines(mask: np.ndarray, axis: int, spacing: float, bands: int = 10) -> list[tuple[float, float]]:
    """Straight lines of the grid's ink running across `axis` (0: vertical lines, found column by column), as
    (offset, slope): x = offset + slope * y for vertical lines, y = offset + slope * x for horizontal ones. Found as
    peaks of the ink's profile in bands across the sheet, the bands' peaks chained into lines and fitted."""
    m = mask if axis == 0 else mask.T
    H = m.shape[0]
    edges = np.linspace(0, H, bands + 1).astype(int)
    pts: list[tuple[float, float]] = []
    for a, b in zip(edges, edges[1:]):
        prof = ndimage.gaussian_filter1d(m[a:b].sum(0).astype(float), 2)
        pk, _ = signal.find_peaks(prof, distance=int(spacing * 0.6), height=(b - a) * 0.06)
        pts += [(float(x), (a + b) / 2) for x in pk]
    # chain the bands' peaks into lines band by band, each line followed by its own drift (a scan is often turned
    # a degree or two, which over a sheet's width moves a line by most of a kilometre)
    by_band: dict[float, list[float]] = {}
    for x, y in pts:
        by_band.setdefault(y, []).append(x)
    lines: list[list[tuple[float, float]]] = []
    for y in sorted(by_band):
        free = list(range(len(lines)))
        for x in sorted(by_band[y]):
            def predict(ln):
                if len(ln) < 2:
                    return ln[-1][0]
                (x1, y1), (x2, y2) = ln[-2], ln[-1]
                return x2 + (x2 - x1) / (y2 - y1) * (y - y2)
            best = min(free, key=lambda i: abs(predict(lines[i]) - x), default=None)
            if best is not None and abs(predict(lines[best]) - x) < spacing * 0.3:
                lines[best].append((x, y))
                free.remove(best)
            else:
                lines.append([(x, y)])
    out = []
    for ln in lines:
        if len(ln) < bands * 0.5:          # a line must run most of the way across: lettering doesn't
            continue
        xs, ys = np.array(ln).T
        slope, off = np.polyfit(ys, xs, 1)
        res = np.abs(xs - (off + slope * ys))
        keep = res < 4
        if keep.sum() >= 3:
            slope, off = np.polyfit(ys[keep], xs[keep], 1)
        out.append((float(off), float(slope)))
    return out


def _darker(lum: np.ndarray, size: int = 7) -> np.ndarray:
    """How much darker each pixel is than its neighbourhood's lightest (a black top-hat): thin dark strokes stand out
    whatever the tint behind them."""
    soft = ndimage.gaussian_filter(lum.astype(np.float32), 1.6)       # a fine ruled tint (the sea) blurs away
    return ndimage.grey_closing(soft, size=(size, size)) - soft


def _spacing(ink: np.ndarray) -> float:
    """The grid's spacing in pixels: the first strong peak of the ink's column profile's autocorrelation, between
    60 and 400 pixels (a stray peak between two lines would halve a spacing read from neighbouring peaks)."""
    prof = ndimage.gaussian_filter1d(ink.sum(0).astype(float), 1.5)
    prof -= prof.mean()
    ac = np.fft.irfft(np.abs(np.fft.rfft(prof, 2 * len(prof))) ** 2)[:400]
    pk, _ = signal.find_peaks(ac[60:400], height=ac[60:400].max() * 0.5)
    lag = 60 + (pk[0] if len(pk) else int(np.argmax(ac[60:400])))
    # refine to sub-pixel by the peak's parabola
    a, b, c = ac[lag - 1], ac[lag], ac[lag + 1]
    shift = 0.5 * (a - c) / (a - 2 * b + c) if (a - 2 * b + c) < 0 else 0.0
    return float(lag + max(-0.5, min(0.5, shift)))


def _lattice(lines: list[tuple[float, float]], across: int, spacing: float) -> tuple[list, np.ndarray]:
    """The lines that sit on a regular lattice, and each one's number from the first. The lattice's phase is the one
    most lines agree on (a stray line, the frame or a stretch of lettering in the grid's ink, doesn't set it); lines
    more than a sixth of a kilometre off it are dropped; then positions are fitted as first + k * spacing, and the
    fit repeated."""
    pos = np.array([o + s * across / 2 for o, s in lines])
    phase = (pos % spacing) / spacing
    bins = np.histogram(phase, bins=24, range=(0, 1))[0]
    k0 = int(np.argmax(bins + np.roll(bins, 1) + np.roll(bins, -1)))
    centre = (k0 + 0.5) / 24
    near = np.abs(((phase - centre) + 0.5) % 1 - 0.5) < 1 / 6
    centre = float(np.angle(np.exp(2j * np.pi * phase[near]).mean()) / (2 * np.pi)) % 1 if near.any() else centre
    keep = np.abs(((phase - centre) + 0.5) % 1 - 0.5) < 1 / 6
    step = spacing
    for tol in (1 / 6, 1 / 6, 1 / 10):        # the last pass tighter: a stray near the lattice goes too
        first = pos[keep].min()
        k = np.rint((pos - first) / step)
        if keep.sum() >= 3:
            step, first = np.polyfit(k[keep], pos[keep], 1)
        keep &= np.abs((pos - first) / step - k) < tol
    first = pos[keep].min()
    k = np.rint((pos - first) / step).astype(int)
    # two lines given one number: keep the nearer
    best: dict[int, int] = {}
    for i in np.flatnonzero(keep):
        if k[i] not in best or abs(pos[i] - first - k[i] * step) < abs(pos[best[k[i]]] - first - k[i] * step):
            best[int(k[i])] = int(i)
    idx = sorted(best.values())
    return [lines[i] for i in idx], k[idx]


class Placed:
    """A scanned sheet placed by its grid: pixel <-> lon/lat, and how well the crossings fit."""

    def __init__(self, sd: SheetDef):
        self.sd = sd
        with Image.open(fetch(sd)) as im:
            self.rgb = np.asarray(im.convert("RGB"))
        a = self.rgb.astype(np.int16)
        ink = INKS[sd.ink](a[..., 0], a[..., 1], a[..., 2])
        ink &= ~ndimage.binary_opening(ink, structure=np.ones((9, 9)))   # solid fills out: only lines are a grid
        H, W = ink.shape
        self._lum = ndimage.gaussian_filter(a.mean(-1).astype(np.float32), 0.8)
        # the grid's lines are ~1 km apart; estimate the spacing from the whole sheet's profile first, each way: a
        # scan can be stretched a little more one way than the other (0.8 % on GSGS 4249's 6F), which over sixty lines
        # is half a kilometre and would lose half the lattice
        core = ink[int(H * .15):int(H * .85), int(W * .05):int(W * .86)]
        spacing, spacing_h = _spacing(core), _spacing(core.T)
        if abs(spacing_h / spacing - 1) > 0.03:     # a stretch is a per cent or two; more is a misread (a sheet of sea)
            spacing_h = spacing
        body = np.zeros_like(ink)
        # the series' window on the scan (atlas/sheets/<series>.yml `body`): inside its margins and clear of the legend
        bl, bt, br, bb = sd.body
        body[int(H * bt):int(H * bb), int(W * bl):int(W * br)] = True
        ink &= body
        v = _lines(ink, 0, spacing)
        h = _lines(ink, 1, spacing_h)
        # number the lines: the first labelled line of each axis is the leftmost (topmost) one inside the frame;
        # a line off the 1 km lattice (a stretch of purple lettering, a road in the same ink) is dropped
        v, km_v = _lattice(v, H, spacing)
        h, km_h = _lattice(h, W, spacing_h)
        self.spacing = spacing
        self.lines = {"vertical": len(v), "horizontal": len(h)}
        px, py, ge, gn = [], [], [], []
        for (ov, sv), kv in zip(v, km_v):
            for (oh, sh_), kh in zip(h, km_h):
                # intersection of x = ov + sv*y and y = oh + sh*x
                x = (ov + sv * oh) / (1 - sv * sh_)
                y = oh + sh_ * x
                px.append(x)
                py.append(y)
                ge.append((sd.east0_km + kv) * 1000)
                gn.append((sd.north0_km - kh) * 1000)
        self.px, self.py = np.array(px), np.array(py)
        to_ll = Transformer.from_crs(GRIDS[sd.grid], "EPSG:4326", always_xy=True)
        ge, gn = np.array(ge), np.array(gn)
        self.shift_km = (0, 0)
        if sd.frame or sd.corners:
            # a first line lost against the frame numbers every line one too late: try shifts, and keep the one that
            # puts every crossing inside the printed frame and within a kilometre of it on every side
            best = None
            for de in range(-2, 3):
                for dn in range(-2, 3):
                    self._fit(*to_ll.transform(ge + de * 1000, gn + dn * 1000))
                    score = self._frame_misfit(self.frame_sides(moved=False), spacing)
                    if best is None or score < best[0]:
                        best = (score, de, dn)
            assert best is not None
            self.shift_km = (best[1], best[2])
            ge, gn = ge + best[1] * 1000, gn + best[2] * 1000
        self.lon, self.lat = to_ll.transform(ge, gn)
        self.lon, self.lat = _moved(np.asarray(self.lon), np.asarray(self.lat), sd.offset_m)
        self._fit(self.lon, self.lat)
        self.mpp = 1000 / spacing

    def _fit(self, lon, lat) -> None:
        A = self._terms(self.px, self.py)
        self.c_lon = np.linalg.lstsq(A, lon, rcond=None)[0]
        self.c_lat = np.linalg.lstsq(A, lat, rcond=None)[0]
        B = self._terms(lon, lat)
        self.c_x = np.linalg.lstsq(B, self.px, rcond=None)[0]
        self.c_y = np.linalg.lstsq(B, self.py, rcond=None)[0]
        res = np.hypot(B @ self.c_x - self.px, B @ self.c_y - self.py)
        self.rms_px = float(np.sqrt(np.mean(res ** 2)))

    def frame_sides(self, moved: bool = True) -> tuple[np.ndarray, np.ndarray]:
        """The printed frame's four sides, 160 points each (north, east, south, west), lon/lat: a graticule box, or a
        rectangle on the sheet's grid through its two printed corners, moved with the drawing by the sheet's offset
        (`moved`; not while the grid's numbering is being tried, before the offset is applied)."""
        t = np.linspace(0.03, 0.97, 160)
        if self.sd.corners:
            fwd = Transformer.from_crs("EPSG:4326", GRIDS[self.sd.grid], always_xy=True)
            (x0, x1), (y0, y1) = (sorted(v) for v in zip(*(fwd.transform(*c) for c in self.sd.corners)))
            gx = np.r_[x0 + (x1 - x0) * t, np.full(160, x1), x0 + (x1 - x0) * t, np.full(160, x0)]
            gy = np.r_[np.full(160, y1), y0 + (y1 - y0) * t, np.full(160, y0), y0 + (y1 - y0) * t]
            lon, lat = Transformer.from_crs(GRIDS[self.sd.grid], "EPSG:4326", always_xy=True).transform(gx, gy)
            return _moved(np.asarray(lon), np.asarray(lat), self.sd.offset_m if moved else (0, 0))
        assert self.sd.frame is not None
        w, s, e, n = self.sd.frame
        return (np.r_[w + (e - w) * t, np.full(160, e), w + (e - w) * t, np.full(160, w)],
                np.r_[np.full(160, n), s + (n - s) * t, np.full(160, s), s + (n - s) * t])

    def _frame_misfit(self, sides, spacing: float) -> float:
        """How far the predicted frame lies from the sheet's own printed frame line: the mean, along the four sides,
        of how light the scan is at its darkest within 4 pixels across the predicted side. The printed neat-line is
        the darkest line there, so the right numbering scores lowest."""
        x, y = self.pixel(*sides)
        lum = self._lum
        H, W = lum.shape
        score = []
        for k in range(len(x)):
            horizontal = k < 160 or 320 <= k < 480
            xi, yi = int(round(x[k])), int(round(y[k]))
            if not (5 <= xi < W - 5 and 5 <= yi < H - 5):
                score.append(255.0)
                continue
            seg = lum[yi - 4:yi + 5, xi] if horizontal else lum[yi, xi - 4:xi + 5]
            score.append(float(seg.min()))
        return float(np.mean(score))

    @staticmethod
    def _terms(a, b):
        a, b = np.asarray(a, dtype=float), np.asarray(b, dtype=float)
        return np.stack([np.ones_like(a), a, b, a * a, a * b, b * b], axis=-1)

    def lonlat(self, x, y):
        A = self._terms(x, y)
        return A @ self.c_lon, A @ self.c_lat

    def pixel(self, lon, lat):
        B = self._terms(lon, lat)
        return B @ self.c_x, B @ self.c_y

    @cached_property
    def bounds(self) -> tuple[float, float, float, float]:
        lon, lat = self.lon, self.lat
        return float(lon.min()), float(lat.min()), float(lon.max()), float(lat.max())

    def report(self) -> dict:
        return {"sheet": self.sd.number, "name": self.sd.name, "crossings": int(len(self.px)), "lines": self.lines,
                "shift_km": list(self.shift_km), "offset_m": list(self.sd.offset_m),
                "px_per_km": round(self.spacing, 1), "fit_rms_m": round(self.rms_px * self.mpp, 1),
                "bounds": [round(v, 4) for v in self.bounds]}


def mosaic(series_name: str, numbers: list[str], bbox_lonlat, mpp: float = 6.0, offsets: dict | None = None):
    """The sheets resampled onto one lon/lat grid over the box (rows north to south, `mpp` metres a pixel): RGB, the
    grid (west, south, east, north, width, height), each sheet's placing report, and each sheet's footprint
    (lon/lat polygon, number, name, edition year). A sheet's footprint is the hull of its grid crossings: the sheets
    of a series share their edge lines, so the footprints tile. Earlier sheets win where two overlap. `offsets`, by
    sheet: an offset measured over the extent's own ground, in place of the series' whole-sheet one (a sheet's drawing
    can sit a few tens of metres differently off its grid from one end to the other)."""
    import dataclasses

    import shapely
    w, s, e, n = bbox_lonlat
    kx = 111320 * math.cos(math.radians((s + n) / 2))
    W, H = int((e - w) * kx / mpp), int((n - s) * 110570 / mpp)
    lon = w + (np.arange(W) + 0.5) / W * (e - w)
    lat = n - (np.arange(H) + 0.5) / H * (n - s)
    LON, LAT = np.meshgrid(lon, lat)
    out = np.full((H, W, 3), 255, dtype=np.uint8)
    have = np.zeros((H, W), dtype=bool)
    reports, hulls = [], []
    # first each sheet's core (the hull of its crossings), then the strip to its frame: a sheet's edge line, on
    # its frame, is seldom found, so the cores stop up to a kilometre short of the next sheet's
    for grow in (0.0, 1.0):
        for num in numbers:
            sd = sheet(series_name, num)
            if offsets and str(num) in offsets:
                sd = dataclasses.replace(sd, offset_m=tuple(float(v) for v in offsets[str(num)]))
            pl = Placed(sd)
            # the sheet's printed frame where the series gives it; else the hull of its crossings, grown to the frame
            hull = (shapely.box(*sd.frame) if sd.frame else _ring(*pl.frame_sides()) if sd.corners
                    else shapely.MultiPoint(np.c_[pl.lon, pl.lat]).convex_hull)
            if not grow:
                reports.append(pl.report())
                hulls.append((hull, sd.number, sd.name, int(sd.edition)))
            if grow and (sd.frame or sd.corners):
                continue
            area = hull.buffer(grow * 1000 / 110570) if grow else hull
            inside = shapely.contains_xy(area, LON, LAT) & ~have
            if inside.any():
                x, y = pl.pixel(LON[inside], LAT[inside])
                for k in range(3):
                    out[..., k][inside] = ndimage.map_coordinates(pl.rgb[..., k], [y, x], order=1,
                                                                  mode="nearest").astype(np.uint8)
                have |= inside
            del pl
    return out, (w, s, e, n, W, H), reports, hulls


def report_json(reports: list[dict]) -> str:
    return json.dumps(reports, indent=1)


def _ring(lon: np.ndarray, lat: np.ndarray):
    """The frame's sides (north west to east, east south to north, south west to east, west south to north: as
    Placed.frame_sides gives them) as one polygon."""
    import shapely
    pts = np.c_[lon, lat].reshape(4, -1, 2)
    return shapely.Polygon(np.concatenate([pts[0], pts[1][::-1], pts[2][::-1], pts[3]]))


def _moved(lon: np.ndarray, lat: np.ndarray, offset_m) -> tuple[np.ndarray, np.ndarray]:
    """Positions moved east and north by metres."""
    de, dn = offset_m
    if not (de or dn):
        return lon, lat
    return lon + de / (111320 * np.cos(np.radians(lat))), lat + dn / 110570


def offset(series_name: str, number: str, ways: list[dict], box=None, reach_m: float = 300.0,
           step_m: float = 10.0) -> dict:
    """How far the sheet's drawing sits from today's ground: today's main roads (OSM trunk to tertiary, `ways` as
    sources.osm gives them) are slid across the sheet's road ink, the sheet placed by its grid alone, and the shift
    that puts most of their length on the ink is kept. The roads are mostly the period's, on their old lines, so the
    shift is the drawing's; a road since moved only lowers the peak. Returns the shift (east, north, metres: the
    `offset_m` to give the sheet), the share of road on ink before and after, and how many metres of road were tried."""
    import dataclasses
    sd = dataclasses.replace(sheet(series_name, number), offset_m=(0.0, 0.0))
    pl = Placed(sd)
    a = pl.rgb.astype(np.int16)
    ink = ROAD_INKS[series(series_name).get("roads", "red")](a[..., 0], a[..., 1], a[..., 2])
    ink = ndimage.binary_dilation(ink, iterations=1)
    w, s, e, n = box or pl.bounds
    main = {"trunk", "primary", "secondary", "tertiary"}
    lon, lat = [], []
    for wy in ways:
        if wy["tags"].get("highway") not in main:
            continue
        c = np.asarray(wy["coords"], float)
        seg = np.hypot(np.diff(c[:, 0]) * 111320 * np.cos(np.radians(c[:-1, 1])), np.diff(c[:, 1]) * 110570)
        cum = np.r_[0, np.cumsum(seg)]
        t = np.arange(0, cum[-1], 12.0)
        lo, la = np.interp(t, cum, c[:, 0]), np.interp(t, cum, c[:, 1])
        keep = (lo > w) & (lo < e) & (la > s) & (la < n)
        lon.append(lo[keep])
        lat.append(la[keep])
    lon, lat = np.concatenate(lon), np.concatenate(lat)
    H, W = ink.shape

    def on_ink(de, dn):
        # a road at its true place shows on a sheet drawn `d` off at its place minus d, in the grid's terms
        x, y = pl.pixel(*_moved(lon, lat, (-de, -dn)))
        xi, yi = np.round(x).astype(int), np.round(y).astype(int)
        ok = (xi >= 0) & (yi >= 0) & (xi < W) & (yi < H)
        return float(ink[yi[ok], xi[ok]].mean()) if ok.any() else 0.0
    grid = np.arange(-reach_m, reach_m + 1e-9, step_m * 3)
    _, be, bn = max((on_ink(de, dn), de, dn) for de in grid for dn in grid)
    fine = np.arange(-step_m * 3, step_m * 3 + 1e-9, step_m)
    score, be, bn = max((on_ink(be + de, bn + dn), be + de, bn + dn) for de in fine for dn in fine)
    return {"sheet": number, "offset_m": [round(float(be)), round(float(bn))], "on_ink_before": round(on_ink(0, 0), 3),
            "on_ink_after": round(score, 3), "road_m": int(len(lon) * 12), "fit_rms_m": pl.report()["fit_rms_m"]}


if __name__ == "__main__":
    # measure a sheet's offset against today's roads, for its `offset_m`:
    #   uv run python -m wwiibook.atlas.gsgs offset gsgs4249 6E europe/france/basse-normandie [west south east north]
    # (with a box: over that ground only, for an extent's `offsets:`)
    import sys

    from . import sources
    cmd, ser, num, region, *bx = sys.argv[1:]
    assert cmd == "offset", "usage: python -m wwiibook.atlas.gsgs offset <series> <sheet> <geofabrik region> [box]"
    if bx:
        box = tuple(float(v) for v in bx)
    else:
        box = Placed(__import__("dataclasses").replace(sheet(ser, num), offset_m=(0.0, 0.0))).bounds
    print(json.dumps(offset(ser, num, sources.osm(region, box)["roads"], box=box if bx else None)))
