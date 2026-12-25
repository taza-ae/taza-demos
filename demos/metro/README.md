---
title: The Dubai Metro as it grew
emoji: 🚇
colorFrom: red
colorTo: green
sdk: static
app_file: index.html
pinned: false
fullWidth: true
header: mini
license: mit
short_description: Dubai Metro from 2009 to the Blue Line, with trips
thumbnail: https://taza-ae-dubai-metro-timeline.static.hf.space/cover.jpg
tags:
  - maps
  - dubai
  - uae
  - metro
  - public-transport
  - transport
  - timeline
  - ridership
datasets:
  - taza-ae/dubai-metro
---

![The Dubai Metro as it grew](cover.jpg)

# The Dubai Metro as it grew

The first 10 stations of the Dubai Metro opened on 9 September 2009. Today 53 metro and 11 tram stations are open, and
the 14-station Blue Line is planned for 9 September 2029. Play the timeline to see each line open and each station get
busier.

- A circle is the average number of trips a day at a station that year.
- Pick a station for its opening date, former names and trips month by month.
- Keyboard: arrow keys move the time, space plays and stops.
- English and Arabic, light and dark.

## Where it comes from

The open dataset [dubai-metro](https://huggingface.co/datasets/taza-ae/dubai-metro) by Taza. Ridership and station
positions: Roads and Transport Authority (RTA) open data, Dubai Data portal. The shoreline behind the lines is from
[dubai-coastline](https://huggingface.co/datasets/taza-ae/dubai-coastline). The page has no base map and makes no
outside calls. RTA has not reviewed this page.

## Limits

Compare stations with each other, not with network totals: since 2022 the station files add up to about 1.3 times the
yearly total RTA publishes. The portal has no usable metro figures for October 2020 to April 2021, September to
November 2023, May and October 2024 or the months after January 2026, nor for the tram since October 2020. Blue Line
stations are placed by the districts RTA names and can be 1 to 2 km from the real sites. Some Arabic station names are
ours, until an official spelling is in the data.

## Who made it

[Taza](https://taza.ae/): the best map of Dubai property, open and free, with AI chat. Open data and tools from the people who know Dubai homes best. [What we do for you](https://taza.ae/about/)

Source code of this Space: [github.com/taza-ae/taza-demos](https://github.com/taza-ae/taza-demos) (MIT).

How to credit: `Source: Taza (https://taza.ae), taza-demos`
