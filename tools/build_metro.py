#!/usr/bin/env python3
"""Put the public dubai-metro tables and a simplified 2026 shoreline into two small files for the metro demo.

  METRO_REPO=../dubai-metro COAST_REPO=../dubai-coastline COAST_CACHE=... python tools/build_metro.py
  python tools/build_metro.py --tables      only the stations and trips, when the shoreline has not changed
"""
import csv, json, os, sys
import numpy as np
from pyproj import Transformer

HERE = os.path.dirname(os.path.abspath(__file__))
METRO = os.path.abspath(os.environ.get("METRO_REPO", os.path.join(HERE, "..", "..", "dubai-metro")))
COAST = os.path.abspath(os.environ.get("COAST_REPO", os.path.join(HERE, "..", "..", "dubai-coastline")))
OUT = os.path.join(HERE, "..", "demos", "metro", "data")
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(COAST, "scripts"))
import build as B  # noqa: E402

TF, W, H = B.grid(10)
UTM = Transformer.from_crs(4326, 32640, always_xy=True)
# Arabic names for stations whose official Arabic spelling is not in the dataset. Ours, marked as such in the output.
AR = json.load(open(os.path.join(HERE, "station_names_ar.json"), encoding="utf-8"))


def local(lon, lat):
    """Metres east and south of the map's top-left corner (UTM zone 40N)."""
    x, y = UTM.transform(lon, lat)
    return round(x - TF.c), round(TF.f - y)


def table(name):
    with open(os.path.join(METRO, name), encoding="utf-8") as f:
        return list(csv.DictReader(f))


def stations():
    feats = {f["properties"]["station_id"]: f for f in json.load(open(os.path.join(METRO, "network", "stations.geojson"), encoding="utf-8"))["features"]}
    names, years, months = {}, {}, {}
    for r in table("network/station_names.csv"):
        if r["kind"] == "name in service":
            names.setdefault(r["station_id"], []).append([r["name"], r["valid_from"], r["valid_to"]])
    for r in table("ridership/ridership_annual.csv"):
        years.setdefault(r["station_id"], {})[int(r["year"])] = [int(float(r["avg_daily_trips"])), int(r["months_used"])]
    for r in table("ridership/ridership_monthly.csv"):
        if r["quality"] in ("ok", "estimated"):
            y, m = map(int, r["month"].split("-"))
            months.setdefault(r["station_id"], {})[(y - 2018) * 12 + m - 1] = int(float(r["trips_per_day"]))
    out = []
    for sid, f in feats.items():
        p = f["properties"]
        s = {"id": sid, "en": p["name_en"], "ar": p["name_ar"] or AR[sid], "mode": p["mode"], "lines": p["lines"].split(";")}
        if not p["name_ar"]:
            s["arOurs"] = 1
        if f["geometry"]:
            s["p"] = local(*f["geometry"]["coordinates"])
        if p["status"] == "open":
            s["open"] = p["opened"]
            merged = {}             # one row per name; interchanges list a name once per line in the source
            for n, a, b in sorted(names.get(sid, []), key=lambda n: n[1]):
                m = merged.setdefault(n, [n, a, b])
                m[2] = "" if not b or not m[2] else max(b, m[2])
            if len(merged) > 1:
                s["names"] = list(merged.values())
            y = {k: v for k, v in years.get(sid, {}).items()}
            if y:
                s["y"] = y
            m = months.get(sid)
            if m:
                last = max(m)
                s["m"] = [m.get(i) for i in range(last + 1)]
        else:
            s["plan"] = p["planned_opening"]
            s["acc"] = p["location_accuracy"]
        out.append(s)
    return out


def lines():
    out = []
    for f in json.load(open(os.path.join(METRO, "network", "lines.geojson"), encoding="utf-8"))["features"]:
        p = f["properties"]
        pts = []
        for c in f["geometry"]["coordinates"]:
            q = local(*c[:2])
            if not pts or pts[-1] != q:
                pts.append(q)
        out.append({"l": p["line"], "a": p["from_station"], "b": p["to_station"], "t": p.get("first_service") or p["planned_opening"],
                    **({"plan": 1} if p["status"] == "planned" else {}), "c": [v for q in pts for v in q]})
    return out


def shore():
    """Outline of the 2026 sea, simplified for a backdrop. Beyond the dataset's box the coast simply runs on
    north-east and south-west, by the same rule as in the coastline demo, so the land does not stop at an edge."""
    from scipy import ndimage as ndi
    from shapely.geometry import LineString
    from skimage import measure
    pad = 3000
    land = ~B.load_year(2026, "sentinel2")
    lab, _ = ndi.label(land)
    land &= np.bincount(lab.ravel())[lab] >= 200
    lab, _ = ndi.label(~land)
    land |= (np.bincount(lab.ravel())[lab] < 300) & (lab > 0)
    soft = ndi.gaussian_filter(land.astype("f4"), 0.8)[::2, ::2]
    rows, cols = np.mgrid[-pad:H + pad:2, -pad:W + pad:2]
    beyond = np.where(rows < 0, cols > 5215 - rows * 0.8, (cols >= W) | (rows > 4953 + (190 - cols) * 0.8)).astype("f4")
    top = pad // 2
    beyond[top:top + soft.shape[0], top:top + soft.shape[1]] = soft
    soft = beyond
    soft[:, 0] = soft[0, :] = soft[:, -1] = soft[-1, :] = 0
    rings = []
    for c in measure.find_contours(soft, 0.5):
        ln = LineString(np.c_[c[:, 1] * 20 - pad * 10 + 5, c[:, 0] * 20 - pad * 10 + 5]).simplify(16)
        if len(ln.coords) < 4:
            continue
        q = np.rint(np.array(ln.coords)[:-1] / 2).astype(int)
        d = np.diff(q, axis=0, prepend=[[0, 0]])
        rings.append(d.ravel().tolist())
    return rings


def main():
    os.makedirs(OUT, exist_ok=True)
    totals = [[int(r["year"]), int(r["rta_published_riders"])] for r in table("ridership/rta_published_totals.csv") if r["mode"] == "metro"]
    json.dump({"stations": stations(), "lines": lines(), "rta": totals}, open(os.path.join(OUT, "metro.json"), "w", encoding="utf-8"),
              ensure_ascii=False, separators=(",", ":"))
    if "--tables" in sys.argv:
        return print("metro.json", os.path.getsize(os.path.join(OUT, "metro.json")))
    json.dump({"unit": 2, "rings": shore()}, open(os.path.join(OUT, "shore.json"), "w"), separators=(",", ":"))
    for n in ("metro.json", "shore.json"):
        print(n, os.path.getsize(os.path.join(OUT, n)))


if __name__ == "__main__":
    main()
