---
title: Dubai rent cheques
emoji: 🧾
colorFrom: indigo
colorTo: yellow
sdk: static
app_file: index.html
pinned: false
fullWidth: true
header: mini
license: mit
short_description: Rent cheque dates, amounts and words in English and Arabic
thumbnail: https://taza-ae-dubai-rent-cheques.static.hf.space/cover.jpg
tags:
  - dubai
  - uae
  - rent
  - cheques
  - tenancy
  - arabic
  - numbers-to-words
  - calculator
datasets:
  - taza-ae/dubai-rent-cheques
---

![Dubai rent cheques](cover.jpg)

# Dubai rent cheques: dates, amounts and words

Type a rent, a start date and a number of cheques, 1 to 12. The page gives the dates, amounts that add up to the fils,
and each amount in English and Arabic words. AED 85,000 in three cheques is one of 28,334 and two of 28,333: the odd
dirham goes on the first cheque.

- One card per cheque: date and weekday, amount, the words in both languages, the days it pays for.
- A date on a weekend can move to the next or the previous working day.
- More settings: term in months, a security deposit, where the odd dirhams go, month ends, the spelling of hundred.
- Copy the words, download the schedule as CSV or add it to a calendar.
- English and Arabic, light and dark.

## Where it comes from

The open library [dubai-rent-cheques](https://github.com/taza-ae/dubai-rent-cheques) by Taza, unchanged, running in
your browser. Its test set of 3,360 amounts in words is the dataset
[dubai-rent-cheques](https://huggingface.co/datasets/taza-ae/dubai-rent-cheques). The page makes no outside calls, and
what you type is not sent anywhere.

## Limits

The Arabic words have not yet been read by a native speaker: check them with your bank or a native speaker before you
copy them onto a real cheque. Your bank's own rules on writing cheques come first. The cards are not pictures of a
cheque. The schedule knows weekends, not public holidays. Amounts in words are for UAE dirhams and fils only. Dubai's
tenancy law sets no number of rent cheques (Law No. 26 of 2007, Article 12); this is a summary, not legal advice.

## Who made it

[Taza](https://taza.ae/): the best map of Dubai property, open and free, with AI chat. Open data and tools from the people who know Dubai homes best. [What we do for you](https://taza.ae/about/)

Source code of this Space: [github.com/taza-ae/taza-demos](https://github.com/taza-ae/taza-demos) (MIT).

How to credit: `Source: Taza (https://taza.ae), taza-demos`
