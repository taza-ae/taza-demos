---
title: Sun on each side of a Dubai home
emoji: ☀️
colorFrom: yellow
colorTo: red
sdk: static
app_file: index.html
pinned: false
fullWidth: true
header: mini
license: mit
short_description: Direct sun on each side of a Dubai home, by month and hour
thumbnail: https://taza-ae-dubai-sunlight-by-side.static.hf.space/cover.jpg
tags:
  - dubai
  - uae
  - sunlight
  - solar
  - sun-path
  - orientation
  - buildings
  - climate
datasets:
  - taza-ae/dubai-sunlight
---

![Sun on each side of a Dubai home](cover.jpg)

# Sun on each side of a Dubai home

In June a north-facing wall in Dubai gets 10.3 hours of direct sun a day and a south-facing wall 3.4. In December the
south wall gets 10.6 hours and the north wall none. Turn the home on the compass, pick a month and an hour, and read
the direct sun on each of its four sides.

- A ring of bars shows the hours of direct sun a day on a wall facing each of 16 compass directions.
- Each side shows its hours of direct sun a day, its energy on a cloudless day, and when the sun is on it on the 15th.
- The year hour by hour for the chosen side, as minutes of sun or as energy. Tap a cell to go to that month and hour.
- Keyboard: arrow keys move the month and the time, space plays and stops the day.
- English and Arabic, light and dark.

## Where it comes from

The open dataset [dubai-sunlight](https://huggingface.co/datasets/taza-ae/dubai-sunlight) by Taza: its tables by month
and hour and its JavaScript functions, unchanged. Sun position follows NOAA's solar calculator. Strength comes from the
Bird and Hulstrom (1981) clear-sky model, fed with Dubai's median dust from the Copernicus Atmosphere Monitoring
Service and water vapour and pressure from ERA5 for each month. The page makes no outside calls.

## Limits

Shade from other towers, trees, fins and deep window reveals is not included: use the figures as the most sun a side
can get. The sky is cloudless, and strength on a real day is usually lower. The figures are for central Dubai in 2027
and for the outside of a wall, not the heat inside a room. The Arabic text has not yet been read by a native speaker.

## Who made it

[Taza](https://taza.ae/): the best map of Dubai property, open and free, with AI chat. Open data and tools from the people who know Dubai homes best. [What we do for you](https://taza.ae/about/)

Source code of this Space: [github.com/taza-ae/taza-demos](https://github.com/taza-ae/taza-demos) (MIT).

How to credit: `Source: Taza (https://taza.ae), taza-demos`
