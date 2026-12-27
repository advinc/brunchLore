# BackyardLore: widening the guide past Florida (plan, 27 Dec 2026)

Reading of Yessi's ask: "more than Florida" = all 50 states.

## Florida-only today
- All 103 animals are Florida species. Native or invasive is judged for Florida only (armadillo "introduced", Cuban treefrog "invasive").
- Best months, habitat and rules text are written for Florida (Florida law, FWC).
- 9 of the 19 reporting groups are Florida-only (FWC, EDDMapS Florida, SNAP and others).
- The "Where did you see it?" choices include "dry, sandy ground".
- The online lore has 29 Florida mentions, including "Florida's first peoples".
- The app's Swift text has 37 (the Tracks game, Native or Invader, Daily Track, Game Center text).
- The store text has 6 ("103 Florida animals"). The website's guide pages, support and privacy pages have more.

## First version
- 9 US regions: Northeast, Southeast, Midwest, Great Plains, Southwest, Rocky Mountains, Pacific Coast, Alaska, Hawaii. Florida stays inside the Southeast, keeping its deep detail.
- Each animal gets the regions where it lives, and where it is native, introduced or invasive. For example, the house sparrow is invasive everywhere, and the armadillo is native in the Southwest and Great Plains but introduced in Florida.
- Keep the current 103, since about 40 already range far beyond Florida. Add about 100 of the animals people most often see around homes in the other regions, for about 200 in all (roughly 15 to 25 per region).
- Sources: US Fish and Wildlife Service, National Park Service, USGS (including its non-native species database), state wildlife agencies, Smithsonian, Cornell Lab's All About Birds, NatureServe, Audubon, university extension services. Each animal lists its sources, the same as today.
- Photos: Wikimedia Commons under CC BY, CC BY-SA or public domain, and US government photos (USFWS, NPS, USGS), which are public domain. Every photo is credited in credits.json.
- Reporting: national groups first (iNaturalist, eBird, HerpMapper, EDDMapS, FeederWatch, NestWatch, Journey North, Monarch Watch, Bumble Bee Watch, FrogWatch USA), plus each state's wildlife agency.

## App changes (new build, 22 or later)
- A "Your region" setting, from the rough location the weather already uses or picked by hand.
- The guide shows your region first. Native or Invader is judged for your region. Best months can differ by region.
- Florida wording in the games and the store text changes to fit.

## Order of work
1. Regions on the current 103.
2. The new animals, with photos and credits.
3. The reporting groups.
4. App code and text.
5. Website and store text.

Everything stays on branches (app repo claude/us-wide, website branch backyardlore-us) until the app that understands regions is ready. If the data went live earlier, the website and older builds would show non-Florida animals with Florida labels.
