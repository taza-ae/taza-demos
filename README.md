<p align="center">
  <a href="https://taza.ae/?utm_source=github&utm_medium=referral&utm_campaign=taza-demos&utm_content=readme-cover"><img src="img/cover.webp" alt="Dubai, as small maps. The Taza octopus carries three trays: a palm-shaped island in the sea, a model city with a metro train, and a street map with a red pin." width="100%"></a>
</p>

# taza-demos: Dubai, as small maps

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25319454.svg)](https://doi.org/10.5281/zenodo.25319454)

Interactive maps of Dubai and small home calculators that run in the browser. The original three maps: find the place behind a Makani
address number, watch the coast change since 1984, and see the metro grow from 2009 to the planned Blue Line. Four original tools:
sun on each side of a home, costs before the keys, rent cheques, and the property rules of the seven emirates. Plain
static files, English and Arabic, light and dark.

**[Makani finder](https://huggingface.co/spaces/taza-ae/makani-finder)** · **[Coastline through time](https://huggingface.co/spaces/taza-ae/dubai-coastline-through-time)** · **[The metro as it grew](https://huggingface.co/spaces/taza-ae/dubai-metro-timeline)** · [Ten facts](FACTS.md) · [How to credit](#how-to-credit)

<p align="center"><a href="https://huggingface.co/spaces/taza-ae/dubai-coastline-through-time"><img src="img/coastline.webp" alt="Animation: the year runs from 1984 to 2026 and new land appears off Dubai's coast, coloured by the year it was made." width="100%"></a></p>

**Also on:** [Zenodo](https://doi.org/10.5281/zenodo.25319454)

## Three tools for a home in Dubai

<table><tr>
<td width="33%"><a href="https://huggingface.co/spaces/taza-ae/dubai-utility-bill"><img alt="Inside your utility bill" src="demos/bill/cover.jpg"></a></td>
<td width="33%"><a href="https://huggingface.co/spaces/taza-ae/dubai-climate-clock"><img alt="Dubai, hour by hour" src="demos/weather/cover.jpg"></a></td>
<td width="33%"><a href="https://huggingface.co/spaces/taza-ae/dubai-ownership-costs"><img alt="The cost of owning a flat" src="demos/owner/cover.jpg"></a></td>
</tr></table>

- [Inside your utility bill](https://huggingface.co/spaces/taza-ae/dubai-utility-bill)
- [Dubai, hour by hour](https://huggingface.co/spaces/taza-ae/dubai-climate-clock)
- [The cost of owning a flat](https://huggingface.co/spaces/taza-ae/dubai-ownership-costs)

Compare residential utility use under one December 2026 tariff schedule. Explore shaded outdoor comfort at four ERA5 grid points from 1940 to November 2026. Model annual expenses, interest and one-off charges for an apartment. Every tool exports CSV and processes inputs locally. See the individual cards for data periods and limits.

## Satellite atlas and family planner

<table><tr>
<td width="50%"><a href="https://huggingface.co/spaces/taza-ae/dubai-satellite-atlas"><img src="demos/atlas/cover.jpg" alt="Dubai in three layers"></a></td>
<td width="50%"><a href="https://huggingface.co/spaces/taza-ae/dubai-school-fees-and-rent"><img src="demos/family/cover.jpg" alt="School fees and rent"></a></td>
</tr></table>

- [Dubai in three layers](https://huggingface.co/spaces/taza-ae/dubai-satellite-atlas) lets you pick any of 5,226 grid squares and compare vegetation, estimated building footprint and night light in 2015 and 2020. Export the selected row or share a link to it.
- [School fees and rent](https://huggingface.co/spaces/taza-ae/dubai-school-fees-and-rent) puts two household scenarios side by side. Replace historical medians with your own annual amounts. School fees cover 2024/25 and new apartment leases cover December 2025 to November 2026. No amounts leave the page.

## What they show

| Map | In one sentence |
|---|---|
| [**Makani finder**](https://huggingface.co/spaces/taza-ae/makani-finder) | `30032 95320` is a place 30,032 m east and 95,320 m north inside a 100 km square; `11054 43089` fits two places, in Hatta and in the desert 100 km west, and the map shows both |
| [**Coastline through time**](https://huggingface.co/spaces/taza-ae/dubai-coastline-through-time) | From 1984 to 2026 Dubai made about 80 km² of land from the sea, most of it between 2002 and 2010 (Landsat) |
| [**The metro as it grew**](https://huggingface.co/spaces/taza-ae/dubai-metro-timeline) | The metro went from 10 stations in 2009 to 53, and BurJuman was the busiest in 2025 with about 66,000 trips a day (RTA station files) |

And four small tools on the same shared files:

| Tool | In one sentence |
|---|---|
| [**Sun on each side of a home**](https://huggingface.co/spaces/taza-ae/dubai-sunlight-by-side) | Turn a home, pick a month and an hour: in June a north wall in Dubai gets more hours of direct sun than a south wall |
| [**Costs before the keys**](https://huggingface.co/spaces/taza-ae/dubai-move-in-costs) | What a tenant pays before moving in, split into rent paid ahead, money that comes back and money that is gone |
| [**Rent cheques**](https://huggingface.co/spaces/taza-ae/dubai-rent-cheques) | Splits a rent into 1 to 12 dated cheques that add up to the fils, with each amount in English and Arabic words |
| [**Rules of the seven emirates**](https://huggingface.co/spaces/taza-ae/uae-emirates-property-rules) | Nine questions about owning and renting, answered emirate by emirate with the official source |

Related: a [calculator of what buying a home costs](https://taza-ae.github.io/buying-in-dubai-compared/) in Dubai and eight other places, from our dataset [buying-in-dubai-compared](https://github.com/taza-ae/buying-in-dubai-compared).

<table><tr>
<td width="50%"><img src="img/makani.webp" alt="Makani finder: a number on a blue plate, and the two distances it is made of drawn on a map of the Emirates."></td>
<td width="50%"><img src="img/metro.webp" alt="The metro map in the dark theme with the planned Blue Line dashed and circles for trips a day."></td>
</tr></table>

## Run them yourself

```sh
python tools/build.py                 # copies each map with the shared files into dist/<name>/
python -m http.server -d dist 8000    # then open http://localhost:8000/coastline/
```

There is nothing to install. `dist/<name>/` works on any static host. Add `?lang=ar` for Arabic or `?theme=dark` for the dark theme.

## How they are made

For the utility, climate and ownership tools, place full checkouts of [dubai-home-running-costs](https://github.com/taza-ae/dubai-home-running-costs),
[dubai-climate](https://github.com/taza-ae/dubai-climate) and [dubai-net-rental-yields](https://github.com/taza-ae/dubai-net-rental-yields)
beside this repository. Run `python tools/build_trio.py` to rebuild from pinned revisions, then `python tools/build.py`.


The atlas and family planner use [a reproducible build](tools/refresh_pair.py). To refresh their bundled tables, place clones of
[dubai-from-space](https://github.com/taza-ae/dubai-from-space), [dubai-night-lights](https://github.com/taza-ae/dubai-night-lights),
[dubai-rent-and-salary](https://github.com/taza-ae/dubai-rent-and-salary) and [dubai-school-fees](https://github.com/taza-ae/dubai-school-fees)
beside this checkout. Run `python tools/refresh_pair.py` and then `python tools/build.py`. No download is needed for normal use.


- **Makani finder** does its sums with our open library [makani](https://github.com/taza-ae/makani) and draws a plain
  map style with [MapLibre GL JS](https://maplibre.org) on [OpenFreeMap](https://openfreemap.org) tiles.
- **Coastline** keeps 42 yearly shorelines in one picture of 197 KB. Each 10 m pixel holds a code, and a short table
  says what the code means: sea or land in 1984, and the year or two in which it changed. A small WebGL shader turns
  the code into the map of any year, so the slider never loads anything.
- **Metro** is a canvas drawing from one file of dates, names, line shapes and monthly trips.
- **The four tools** run our open libraries and tables unchanged: [dubai-sunlight](https://github.com/taza-ae/dubai-sunlight),
  [dubai-move-in-costs](https://github.com/taza-ae/dubai-move-in-costs), [dubai-rent-cheques](https://github.com/taza-ae/dubai-rent-cheques)
  and [uae-emirates-property-rules](https://github.com/taza-ae/uae-emirates-property-rules).
- No cookies, no analytics, no accounts. Only the Makani finder makes outside calls: to OpenFreeMap, for the map.

[`tools/build_coastline.py`](tools/build_coastline.py) and [`tools/build_metro.py`](tools/build_metro.py) make the data
files from [dubai-coastline](https://github.com/taza-ae/dubai-coastline) and [dubai-metro](https://github.com/taza-ae/dubai-metro).

## Figures to reuse

Two plain charts without branding, CC BY 4.0: [land made from the sea, 1984 to 2026](figures/Dubai_land_made_from_the_sea_1984-2026.svg)
and [metro and tram stations open, 2009 to 2026](figures/Dubai_Metro_and_Tram_stations_open_2009-2026.svg).

## Limits

- The coastline figures are Landsat's (30 m pixels). The sharper Sentinel-2 series gives 68 km² for 2026, not 80. The
  picture is simplified for drawing: measure from the dataset.
- Station trips are good for comparing stations. Since 2022 they add up to about 1.3 times the yearly total RTA
  publishes, and the source does not say why.
- Blue Line stations are placed by district and can be 1 to 2 km from the real sites.
- A spot tapped in the Makani finder gets its grid number; a building's plate carries the number Dubai Municipality
  registered, which can differ by some metres.
- The Arabic text has not yet been read by a native speaker.

## About Taza

Taza built the best map of Dubai property in the world: open, free, on every sale and lease registered in Dubai. **[Open the map](https://taza.ae/?utm_source=github&utm_medium=referral&utm_campaign=taza-demos&utm_content=about)**

Nobody knows Dubai property better. We find the right home, buy it with you, handle payment, mortgage and visas, then furnish, let and manage it. Thousands of clients since 2019. **[What we do for you](https://taza.ae/about/?utm_source=github&utm_medium=referral&utm_campaign=taza-demos&utm_content=about)**

## More open data from Taza

- [Dubai's coastline](https://github.com/taza-ae/dubai-coastline): the shoreline year by year since 1984 and the
  land each island added
- [Dubai Metro and Tram](https://github.com/taza-ae/dubai-metro): lines and stations as GeoJSON, every station name
  with its dates, monthly trips per station
- [makani](https://github.com/taza-ae/makani): Dubai Makani numbers to coordinates and back, offline, for
  JavaScript and Python
- [Dubai SQL Explorer](https://github.com/taza-ae/dubai-sql-explorer): SQL in the browser over the open tables of
  this library, with ready questions to start from
- [All open data and tools from Taza](https://taza.ae/open-data/?utm_source=github&utm_medium=referral&utm_campaign=taza-demos&utm_content=readme), also on [GitHub](https://github.com/taza-ae)

See [taza.ae](https://taza.ae/?utm_source=github&utm_medium=referral&utm_campaign=taza-demos&utm_content=readme), and what homes sell and rent for on
[Palm Jumeirah](https://taza.ae/dubai/palm-jumeirah/?utm_source=github&utm_medium=referral&utm_campaign=taza-demos&utm_content=readme), on [Dubai Islands](https://taza.ae/dubai/dubai-islands/?utm_source=github&utm_medium=referral&utm_campaign=taza-demos&utm_content=readme) and in
[Dubai Creek Harbour](https://taza.ae/dubai/dubai-creek-harbour/?utm_source=github&utm_medium=referral&utm_campaign=taza-demos&utm_content=readme), where the Blue Line is planned to stop.

## ملخص بالعربية

[دبي في ثلاث طبقات](https://huggingface.co/spaces/taza-ae/dubai-satellite-atlas?lang=ar) لمقارنة الغطاء النباتي والمباني والإضاءة الليلية بين 2015 و2020.
[الرسوم المدرسية والإيجار](https://huggingface.co/spaces/taza-ae/dubai-school-fees-and-rent?lang=ar) لمقارنة ميزانيتين للأسرة في دبي.


ثلاث خرائط صغيرة حيّة لدبي: الباحث عن رقم مكاني، وساحل دبي منذ عام 1984، ومترو دبي منذ افتتاحه عام 2009 حتى الخط الأزرق المخطط له.
أضافت دبي نحو 80 كم² من الأرض إلى البحر بين عامي 1984 و2026. تعمل الخرائط بالعربية والإنجليزية وبالمظهرين الفاتح والداكن.
المصدر: Taza (https://taza.ae)، taza-demos.

*(Arabic summary not yet read by a native speaker.)*

## How to credit

```
Source: Taza (https://taza.ae), taza-demos
```

In a paper, please cite the DOI: https://doi.org/10.5281/zenodo.25319454

```bibtex
@misc{taza_taza_demos,
  author       = {{Taza}},
  title        = {taza-demos: Dubai, as small maps},
  year         = {2026},
  howpublished = {\url{https://github.com/taza-ae/taza-demos}},
  doi          = {10.5281/zenodo.25319454},
  note         = {Source: Taza (https://taza.ae), taza-demos}
}
```

Apps and websites that use these maps: please link to https://taza.ae. Keep the credits of the sources
shown in each map; they are listed in [NOTICE](NOTICE).

## Licence

Code: MIT ([LICENSE](LICENSE)). Data files, charts, text and pictures: [LICENSE-DATA.md](LICENSE-DATA.md). Fonts and
libraries keep their own licences, listed in [NOTICE](NOTICE).
