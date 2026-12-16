#!/usr/bin/env python3
"""Two plain SVG charts, without branding, from the public datasets (needs COAST_REPO; the metro data is in this repository)."""
import csv, json, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "..", "figures")
COAST = os.environ.get("COAST_REPO", os.path.join(HERE, "..", "..", "dubai-coastline"))
W, H, L, R, T, B = 900, 520, 64, 190, 64, 70


def chart(name, title, unit, years, top, step, bands, note, desc, bars=False):
    x = lambda y: L + (y - years[0]) / (years[-1] - years[0]) * (W - L - R); y_ = lambda v: H - B - v / top * (H - B - T)
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" font-family="Helvetica, Arial, sans-serif" role="img"><title>{title}</title><desc>{desc}</desc>',
         f'<rect width="{W}" height="{H}" fill="#fff"/><text x="{L}" y="30" font-size="20" font-weight="700" fill="#222">{title}</text><text x="{L}" y="50" font-size="13" fill="#555">{unit}</text>']
    for v in range(0, top + 1, step):
        o.append(f'<line x1="{L}" x2="{W-R}" y1="{y_(v):.1f}" y2="{y_(v):.1f}" stroke="#ddd"/><text x="{L-14}" y="{y_(v)+4:.1f}" font-size="13" text-anchor="end" fill="#555">{v}</text>')
    for y in years:
        if y % 5 == 0 or y in (years[0], years[-1]):
            if y != years[-1] and years[-1] - y < 2: continue
            o.append(f'<text x="{x(y):.1f}" y="{H-B+22}" font-size="13" text-anchor="middle" fill="#555">{y}</text>')
    base = {y: 0 for y in years}
    for label, colour, val in bands:
        hi = {y: base[y] + val[y] for y in years}
        pts = [f"{x(y):.1f},{y_(hi[y]):.1f}" for y in years] + [f"{x(y):.1f},{y_(base[y]):.1f}" for y in reversed(years)]
        if bars:
            o += [f'<rect x="{x(y)-9:.1f}" y="{y_(hi[y]):.1f}" width="18" height="{y_(base[y])-y_(hi[y]):.1f}" fill="{colour}"/>' for y in years if val[y]]
        else:
            o.append(f'<polygon points="{" ".join(pts)}" fill="{colour}" fill-opacity=".85"/>')
        mid = (hi[years[-1]] + base[years[-1]]) / 2
        o.append(f'<text x="{W-R+16}" y="{y_(mid)+5:.1f}" font-size="14" fill="#222">{label.format(format(val[years[-1]], "g"))}</text>'); base = hi
    o.append(f'<text x="{L}" y="{H-14}" font-size="12" fill="#555">{note}</text></svg>')
    open(os.path.join(OUT, name), "w", encoding="utf-8").write("\n".join(o) + "\n"); print(name)


rows = [r for r in csv.DictReader(open(os.path.join(COAST, "land_added.csv"), encoding="utf-8")) if r["zone"] == "all" and r["source"] == "Landsat"]
land = {int(r["year"]): float(r["land_added_km2"]) for r in rows}
chart("Dubai_land_made_from_the_sea_1984-2026.svg", "Land made from the sea, Dubai, 1984 to 2026", "Square kilometres, net of land lost to water, against 1984", sorted(land), 90, 10,
      [("{} km² in 2026", "#2f7f9e", {y: round(v, 1) for y, v in land.items()})], "Abu Dhabi border to Sharjah. Source: Taza, dubai-coastline, from Landsat imagery (USGS). CC BY 4.0", "Area chart of net land added to Dubai's coast")
S = [s for s in json.load(open(os.path.join(HERE, "..", "demos", "metro", "data", "metro.json"), encoding="utf-8"))["stations"] if s.get("open")]
years = list(range(2009, 2027)); n = lambda mode: {y: sum(s["mode"] == mode and s["open"] <= f"{y}-12-31" for s in S) for y in years}
chart("Dubai_Metro_and_Tram_stations_open_2009-2026.svg", "Metro and tram stations open, Dubai, 2009 to 2026", "Stations in service at the end of each year", years, 70, 10,
      [("{} metro", "#c0392b", n("metro")), ("{} tram", "#e2a03f", n("tram"))], "Union and BurJuman serve two lines and are counted once. Source: Taza, dubai-metro, from RTA announcements. CC BY 4.0", "Stacked bar chart of stations in service", bars=True)
