# BackyardLore for the whole world: how big a build is it? (27 Dec 2026)

## Short answer
This is a large build. Most of the work is writing checked animal facts. The app code changes are medium-sized, and they need one Mac turn of about 2 hours to build and test. Keeping the photos online keeps the download about the same size as today.

## A good first version
- About 300 animals: the 103 already in the guide, about 45 more US animals (43 written), and about 150 of the best-known animals from the rest of the world.
- 12 world regions:
  - the United States and Canada (US split into 9 smaller regions, as already written)
  - Mexico, Central America and the Caribbean
  - South America
  - Europe
  - North Africa and the Middle East
  - Africa south of the Sahara
  - South Asia
  - East Asia
  - Southeast Asia
  - Australia and New Guinea
  - New Zealand and the Pacific islands
  - Antarctica and the open ocean (penguins, whales, albatrosses)
- About 10 to 20 animals per region at launch, picked from the animals people most often see near homes, parks and beaches, plus each region's famous animals.
- The region setting works by country, so any country maps to its region. US states map to the 9 US regions.

## What already works anywhere
- Weather: Open-Meteo covers the whole world. But the app always shows °F and mph, so it needs to follow the phone's units (°C, km/h).
- The guide, Lore and Ask pages read whatever is in the online data.
- Sightings, photos from the library, Bingo squares the user writes, and Game Center.

## What must change in code (build 22)
1. A region setting: country from the rough location the weather already uses, or picked by hand. The guide shows your region first, with a filter for All, Your region and Your country.
2. Native or invasive judged for your region. Native or Invader uses the animals of your region, and the extra invaders now hard-coded for Florida move into the data.
3. Seasons flip south of the equator. The best months, the season Bingo card and the "when to see it" text shift by 6 months in the south. Near the equator it switches to wet and dry seasons where the data says so.
4. Units follow the phone (inches or cm, °F or °C, miles or km), for weather and animal sizes. The data keeps both.
5. Safety and emergency text by country. The Ask page now gives US-only crisis and poison numbers. That must use the right number for each country, or a general "call your local emergency number" where we can't confirm one.
6. Reporting groups by country: iNaturalist, GBIF, eBird and HerpMapper work everywhere, plus national groups and wildlife agencies.
7. Rules text by country (laws differ). Until a country's rule is checked, a general rule: watch, don't touch, don't feed, check local law.
8. Games:
   - Daily Track and the Tracks game use a fixed list of Florida tracks. They need world tracks or region filtering.
   - Look-alike Showdown only has the animals with written field marks. It needs marks for the new animals.
   - Lore Match and Animal Cards already read the data.
9. Store text, website, privacy page ("downloads content from brunchlore.com" stays true) and the app subtitle.

The biggest part is the content: about 150 world animals with checked facts, photos and credits, plus the per-country safety, rules and reporting groups.

## Can animals be added later, without an app update?
Yes. New animals, text and photos come from brunchlore.com's guide data. The app checks it every 6 hours and keeps a copy for offline use. Build 22 needs the region code first. After that, adding animals is a website change only.
- Offline: the guide text is saved on the phone after the first download. A photo is kept only if it has been shown once, in a cache of up to 80 MB that iOS can clear. If a photo hasn't been downloaded yet, the app shows a placeholder. Six animals have photos built into the app.

## Fit outside the US
- Weather: yes, worldwide (units need fixing).
- Tides: the app has no tides. It's a new feature, so it's paused.
- Look-alikes: yes, written per animal.
- Seasons: yes, with the flip in the south and wet and dry seasons near the equator.
- Native or invasive: yes, per region.
- Reporting groups: yes. Worldwide groups everywhere, national ones where they exist.
- Rules: yes, but country by country, with a general rule until each is checked.
- Stories: the world tales already cover many countries. "Florida's first peoples" becomes one of several regional stories.
- Units: must follow the phone.
- Safety: venomous animals are flagged per animal. Emergency numbers by country, checked against official sources.
- Games: yes, after the track and look-alike changes above.

## Download size
The app's pictures and data are about 7 MB today. Animal photos come from the website, so the download stays about the same. Bundling 300 photos would add about 25 to 30 MB; we don't need to.

## Order of work
1. World region data and ranges for every animal.
2. The world animals, region by region.
3. Code for build 22.
4. Safety, rules and reporting groups by country.
5. Website and store text.
6. A Mac turn to build and test.
7. Yessi's yes before submitting.
