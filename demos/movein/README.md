---
title: Before the keys in Dubai, line by line
emoji: 🔑
colorFrom: red
colorTo: green
sdk: static
app_file: index.html
pinned: false
fullWidth: true
header: mini
license: mit
short_description: What a Dubai tenant pays before the keys, with sources
thumbnail: https://taza-ae-dubai-move-in-costs.static.hf.space/cover.jpg
tags:
  - dubai
  - uae
  - real-estate
  - rent
  - tenancy
  - housing
  - calculator
  - cost-of-living
datasets:
  - taza-ae/dubai-move-in-costs
---

![What you pay before the keys to a rented home in Dubai](cover.jpg)

# What you pay before the keys to a rented home in Dubai

Every dirham a tenant pays before getting the keys to a rented home in Dubai, item by item. For an unfurnished flat at
AED 85,000 a year, paid in four cheques through a broker, a tenant hands over AED 32,295.25 before the keys:
AED 21,250 of it is rent paid ahead, AED 6,250 comes back at the end, and AED 4,795.25 is gone for good.

- Enter the yearly rent, flat or villa, furnished or not, the number of cheques, with or without a broker, and the
  quotes for cooling, gas, internet and the building permit.
- The total is split into rent paid ahead, money that comes back, and money that is gone.
- Each line of the bill says who is paid and what sets the amount. Open it for the working, how the money comes back
  and the official source.
- Then what the first and second years cost on top of rent, and what leaving costs.
- English and Arabic, light and dark.

## Where it comes from

The open dataset [dubai-move-in-costs](https://huggingface.co/datasets/taza-ae/dubai-move-in-costs) by Taza. The
arithmetic is done in the browser by the dataset's own JavaScript library, copied unchanged into `vendor/` and checked
against the dataset's test cases. Official fees are as published by the Dubai Land Department and DEWA on
17 December 2026. The page makes no outside calls. None of the authorities named has reviewed or endorsed this work.

## Limits

Dubai only, residential homes. Not covered: holiday homes, rooms in shared flats, company leases, and moving companies.
The 5% deposit and 5% commission are market customs, not law, and your contract may say otherwise. VAT on DEWA's
activation and move-out charges is not stated on DEWA's pages and is not added. Cooling, gas, internet and building
permits are set by companies and buildings, so they start at zero: enter what you are quoted. This is information from
public sources, not legal or financial advice. The authority's own page, the Arabic text of a law and your signed
contract prevail. The Arabic text was written by us and has not yet been read by a native speaker, and the notes inside
each line are shown in English as the records give them.

## Who made it

[Taza](https://taza.ae/): the best map of Dubai property, open and free, with AI chat. Open data and tools from the people who know Dubai homes best. [What we do for you](https://taza.ae/about/)

Source code of this Space: [github.com/taza-ae/taza-demos](https://github.com/taza-ae/taza-demos) (MIT).

How to credit: `Source: Taza (https://taza.ae), taza-demos`
