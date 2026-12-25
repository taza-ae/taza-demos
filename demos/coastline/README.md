---
title: Dubai's coastline through time
emoji: 🏝️
colorFrom: blue
colorTo: green
sdk: static
app_file: index.html
pinned: false
fullWidth: true
header: mini
license: mit
short_description: Slide the years and watch Dubai make land from the sea
thumbnail: https://taza-ae-dubai-coastline-through-time.static.hf.space/cover.jpg
tags:
  - maps
  - dubai
  - uae
  - satellite
  - remote-sensing
  - coastline
  - land-reclamation
  - landsat
  - sentinel-2
datasets:
  - taza-ae/dubai-coastline
---

![Dubai's coastline through time](cover.jpg)

# Dubai's coastline through time

From 1984 to 2026 Dubai made about 80 km² of land from the sea (Landsat, whole coast from the Abu Dhabi border to
Sharjah). Move the slider and see it happen; every new piece is coloured by the year it appeared.

- **Compare two years** to see only what changed between them.
- Pick an island, port or canal to see its own history.
- Keyboard: arrow keys move the year, space plays and stops.
- English and Arabic, light and dark.

## Where it comes from

The open dataset [dubai-coastline](https://huggingface.co/datasets/taza-ae/dubai-coastline) by Taza. Landsat imagery
courtesy of the U.S. Geological Survey. Contains modified Copernicus Sentinel data (2017-2026). The page has no base map
and makes no outside calls.

## Limits

The figures are the dataset's Landsat rows. Landsat sees 30 m pixels, so thin channels and breakwaters are read a little
high: the sharper Sentinel-2 series gives 68 km² for the whole coast in 2026. The picture is simplified for drawing;
measure from the dataset, not from the picture. No clear satellite picture of 1985 exists.

## Who made it

[Taza](https://taza.ae/): the best map of Dubai property, open and free, with AI chat. Open data and tools from the people who know Dubai homes best. [What we do for you](https://taza.ae/about/)

Source code of this Space: [github.com/taza-ae/taza-demos](https://github.com/taza-ae/taza-demos) (MIT).

How to credit: `Source: Taza (https://taza.ae), taza-demos`
