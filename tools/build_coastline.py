#!/usr/bin/env python3
"""Pack 42 yearly shorelines into one small file the coastline demo can play like a film.

Input: the public dataset https://github.com/taza-ae/dubai-coastline, rebuilt once with its own
`scripts/build.py run --source all` so that its yearly sea masks are in the cache folder.

  COAST_REPO=../dubai-coastline COAST_CACHE=../dubai-coastline/cache python tools/build_coastline.py

  python tools/build_coastline.py --tables      only the figures and the zone boxes, when the shorelines have not changed

Idea: instead of 42 maps, keep one picture in which every 10 m pixel carries a code, and a short table
that says what the code means: what the pixel was in 1984 and the year or two in which it changed.

  1. Landsat gives one steady series, 1984-2026. Each 30 m pixel gets the simplest history that fits it:
     no change, one change, or two changes if that removes at least four misfit years per extra step.
  2. The 2026 Sentinel-2 mask (10 m) gives the final shape, so channels between fronds stay open.
     Pixels where the two sensors disagree take the history of the nearest pixel within 90 m that agrees.
  3. Changes smaller than 0.8 ha are dropped.

The picture is for looking. The figures beside it are read from the dataset's own land_added.csv.
"""
import csv, gzip, json, os, sys
import numpy as np
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.environ.get("COAST_REPO", os.path.join(HERE, "..", "..", "dubai-coastline")))
OUT = os.path.join(HERE, "..", "demos", "coastline", "data")
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(REPO, "scripts"))
import build as B  # noqa: E402  the dataset's own script

YEARS = [1984] + list(range(1986, 2027))   # no clear satellite picture of 1985 exists
NONE = 99
TILE = 512
SEA, LAND, GAIN, LOSS, GAIN_LOSS, LOSS_GAIN = range(6)


def histories():
    """Best-fitting history of every 30 m pixel: state in 1984 and up to two years of change."""
    v = np.stack([~B.load_year(y, "landsat") for y in YEARS]).astype("i1")
    n = len(YEARS)
    land = np.concatenate([np.zeros((1,) + v.shape[1:], "i1"), np.cumsum(v, 0, dtype="i1")])
    sea = np.arange(n + 1, dtype="i1")[:, None, None] - land
    total = land[n]
    best = np.minimum(n - total, total).astype("f4")
    start = (total * 2 >= n).astype("i1")
    t1 = np.full(total.shape, NONE, "i2")
    t2 = np.full(total.shape, NONE, "i2")

    def offer(cost, s, a, b, penalty):
        m = cost + penalty < best
        best[m] = (cost + penalty)[m]
        start[m], t1[m], t2[m] = s, a, b

    for k in range(1, n):
        after_land = total - land[k]
        offer(land[k] + (n - k - after_land), 0, k, NONE, 1)
        offer(sea[k] + after_land, 1, k, NONE, 1)
    for a in range(1, n - 2):
        for b in range(a + 3, n):
            mid = land[b] - land[a]
            end = total - land[b]
            offer(land[a].astype("i2") + (b - a - mid) + end, 0, a, b, 4)
            offer(sea[a].astype("i2") + mid + (n - b - end), 1, a, b, 4)
    return start, t1, t2


def codes():
    start, t1, t2 = histories()
    _, w, h = B.grid(10)
    up = lambda a: np.repeat(np.repeat(a, 3, 0), 3, 1)[:h, :w]
    start, t1, t2 = up(start), up(t1), up(t2)
    final = ~B.load_year(2026, "sentinel2")

    kind = np.where(start == 1, LAND, SEA).astype("u1")
    one, two = (t1 < NONE) & (t2 == NONE), t2 < NONE
    kind[one & (start == 0)] = GAIN
    kind[one & (start == 1)] = LOSS
    kind[two & (start == 0)] = GAIN_LOSS
    kind[two & (start == 1)] = LOSS_GAIN
    ends_land = np.isin(kind, [LAND, GAIN, LOSS_GAIN])
    k0, a0, b0 = kind.copy(), t1.copy(), t2.copy()

    for wrong, right in ((final & ~ends_land, ends_land), (~final & ends_land, ~ends_land)):
        dist, near = ndi.distance_transform_edt(~right, return_indices=True)
        ok = wrong & (dist <= 9)
        for dst, src in ((kind, k0), (t1, a0), (t2, b0)):
            dst[ok] = src[near[0][ok], near[1][ok]]
        rest = wrong & ~ok
        if not rest.any():
            continue
        t2[rest] = NONE
        if final[rest].all():      # thin works only Sentinel-2 can see: dated by its own series
            seen = np.stack([~B.load_year(y, "sentinel2")[rest] for y in range(2017, 2027)])
            kind[rest] = GAIN
            t1[rest] = YEARS.index(2017) + np.argmax(seen, 0)
        else:
            kind[rest], t1[rest] = SEA, NONE

    made = kind == GAIN            # soften the 30 m steps between neighbouring years
    num = ndi.uniform_filter(np.where(made, t1, 0).astype("f4"), 5)
    den = ndi.uniform_filter(made.astype("f4"), 5)
    t1 = np.where(made, np.rint(num / np.maximum(den, 1e-6)).astype("i2"), t1)

    lab, _ = ndi.label(kind >= GAIN)
    small = (np.bincount(lab.ravel())[lab] < 80) & (kind >= GAIN)
    kind[small], t1[small], t2[small] = final[small], NONE, NONE

    key = kind.astype("i4") * 10000 + np.where(kind >= GAIN, t1, NONE) * 100 + np.where(kind >= GAIN_LOSS, t2, NONE)
    values, inverse, count = np.unique(key, return_inverse=True, return_counts=True)
    inverse = inverse.reshape(key.shape)
    size = dict(zip(values.tolist(), count.tolist()))
    simple = [x for x in size if x // 10000 < GAIN_LOSS]
    twostep = sorted((x for x in size if x // 10000 >= GAIN_LOSS), key=lambda x: -size[x])
    keep = sorted(simple + twostep[: 255 - len(simple)])
    index = {x: i for i, x in enumerate(keep)}
    still = {GAIN_LOSS: index[SEA * 10000 + 9999], LOSS_GAIN: index[LAND * 10000 + 9999]}
    remap = np.array([index.get(x, still.get(x // 10000, 0)) for x in values.tolist()], "u1")
    table = []
    for x in keep:
        k, a, b = x // 10000, x // 100 % 100, x % 100
        table += [int(k in (LAND, LOSS, LOSS_GAIN)), YEARS[a] if a != NONE else 0, YEARS[b] if b != NONE else 0]
    return remap[inverse], table


def pack(code):
    """512 px tiles; a tile of one colour is stored as a number, the rest go into one gzip file."""
    h, w = code.shape
    rows, cols = -(-h // TILE), -(-w // TILE)
    p = np.pad(code, ((0, rows * TILE - h), (0, cols * TILE - w)), mode="edge")
    index, tiles = [], []
    for r in range(rows):
        for c in range(cols):
            t = p[r * TILE:(r + 1) * TILE, c * TILE:(c + 1) * TILE]
            if (t == t[0, 0]).all():
                index.append(-1 - int(t[0, 0]))
            else:
                index.append(len(tiles))
                tiles.append(t)
    return rows, cols, index, np.stack(tiles)


def zones():
    """Box of each project zone, [west, north, east, south] in metres from the picture's top-left corner."""
    from pyproj import Transformer
    tf, _, _ = B.grid(10)
    utm = Transformer.from_crs(4326, 32640, always_xy=True)
    out = {}
    for f in json.load(open(os.path.join(REPO, "zones.geojson")))["features"]:
        xy = [utm.transform(*p) for p in f["geometry"]["coordinates"][0]]
        xs, ys = [p[0] - tf.c for p in xy], [tf.f - p[1] for p in xy]
        out[f["properties"]["zone"]] = [round(v) for v in (min(xs), min(ys), max(xs), max(ys))]
    return out


def figures():
    series = {}
    with open(os.path.join(REPO, "land_added.csv")) as f:
        for r in csv.DictReader(f):
            s = series.setdefault(r["zone"], {"landsat": [], "sentinel2": []})
            s["landsat" if r["source"] == "Landsat" else "sentinel2"].append(float(r["land_added_km2"]))
    assert all(len(s["landsat"]) == len(YEARS) and len(s["sentinel2"]) == 10 for s in series.values())
    return series


def main():
    if "--tables" in sys.argv:
        path = os.path.join(OUT, "coast.json")
        meta = json.load(open(path))
        meta["series"], meta["zones"] = figures(), zones()
        json.dump(meta, open(path, "w"), separators=(",", ":"))
        return print("zones", len(meta["zones"]))
    code, table = codes()
    tf, w, h = B.grid(10)
    rows, cols, index, tiles = pack(code)
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, "coast.bin"), "wb") as f:
        f.write(gzip.compress(tiles.tobytes(), 9, mtime=0))
    json.dump({"x0": tf.c, "y0": tf.f, "res": 10, "width": w, "height": h, "tile": TILE, "rows": rows, "cols": cols,
               "layers": len(tiles), "index": index, "table": table, "years": YEARS, "series": figures(), "zones": zones()},
              open(os.path.join(OUT, "coast.json"), "w"), separators=(",", ":"))
    print("codes", len(table) // 3, "tiles", len(tiles), "bytes", os.path.getsize(os.path.join(OUT, "coast.bin")))


if __name__ == "__main__":
    main()
