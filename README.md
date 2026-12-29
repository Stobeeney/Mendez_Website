# Mendez website

An interactive map of Mendez, Cavite. Illustrated landmark sprites sit on a real, restyled street map.

What it does:
- Shows the whole town as a tilted 3D cartoon map, built from OpenStreetMap data.
- Marks 46 landmarks and more (still developing): schools, churches, barangay halls, health, civic and leisure spots, each with its own little building.
- Finds a landmark by name, barangay or type through search.
- Opens a detail panel with real photos for 9 landmarks so far.
- After you sign up and pin your home, tells you whether a tricycle/bukyo or a jeep can take you to each landmark, and animates the trip on the map.
- Works on phones.

## Run on localhost

```bash
cd "~/Documents/mendez website"
python3 -m http.server 5500
```

Then open http://localhost:5500. You need a web server, because opening `index.html` straight from the file system blocks loading the boundary file.

## Files

| Path | What it is |
|---|---|
| `index.html` | Page layout |
| `css/style.css` | All styling (white minimalist and pastel accents) |
| `js/data.js` | **Landmarks: names, coordinates, descriptions. Edit this to add or change places.** |
| `js/cartoon-style.js` | The cartoon 3D base map: raised town slab, curbed roads, pastel buildings, trees. Colors are in the `C` object at the top |
| `js/boundary.js` | Mendez boundary bundled for the style (same data as `data/mendez-boundary.geojson`) |
| `js/sprites.js` | Cartoon isometric building drawings (church, hall, market, school, hospital, barn, farm, court, barangay hall) |
| `js/app.js` | Map setup, markers, hover cards, detail panel, filters, search |
| `js/account.js` | Sign up (name, barangay, street), home pin, and the "How to get here" comparison |
| `js/routing.js` | In-browser route finder over `data/roads.json`, with the roads each vehicle can use; tricycles and jeeps follow one-way streets, passenger jeeps keep to their highway and Poblacion routes, and for places off them (Anuling, Panungyan and others) a jeep-to-the-palengke + tricycle/bukyo option appears |
| `js/houses.js` | Splits the map's buildings into single houses, each with its own pastel colour, and plants trees on empty land |
| `world/` | Real Google Street View of Mendez in Google's embedded viewer: pick a place or tap a road on the map |
| `js/pasko.js` | Christmas look (December 1 to 26) and New Year look with fireworks (December 27 to January 6). Preview with `?pasko=1` or `?newyear=1` |
| `js/chat.js` | The "Ask" helper: answers about places, rides and weather in English or Tagalog, all inside the browser |
| `js/guide.js` | Three-step guide on the first visit |
| `js/life.js` | Jeeps and tricycles driving on the real roads, and drifting clouds |
| `js/sky.js` | Shows the real weather and time of day on the map, from the sun's position over Mendez. Preview with `?sky=sunrise`, `day`, `hapon`, `sunset`, `night`, `rain`, `storm` or `fog` |
| `js/weather.js` | Current weather and 4-day forecast for Mendez, from Open-Meteo |
| `data/roads.json` | Mendez road network from OpenStreetMap (fetched 2026-12-13; one-way tags added 2026-12-20) |
| `data/mendez-boundary.geojson` | Municipal boundary of Mendez, from OpenStreetMap |
| `images/` | Landmark photos from Wikimedia Commons (see Photo credits) |
| `events.html`, `js/events.js` | Events and announcements page. Add events to the list in `js/events.js`; it shows "No events yet" while the list is empty |
| `diorama.html` | Earlier fully illustrated (non-geographic) version |
| `mendez-ad.mp4`, `mendez-ad-8s.mp4` | Promo videos: about 50 s with a Taglish voiceover, and an 8 s cut with sound effects only |

## Adding a landmark

1. Find its coordinates: right-click the place in Google Maps and copy the lat/lng.
2. Add an entry to `js/data.js` with a `sprite` (see `js/sprites.js` for the list, e.g. `hall`, `church`, `chapel`, `school`, `clinic`, `library`, `fire`, `police`, `brgy`) and a `cat` (category).
3. For a photo, save it as `images/<id>.jpg`. The panel picks it up automatically. Add a `photo` field with the credit and license if it came from Wikimedia Commons.
4. Barangay halls can set their own `wall` and `roof` colors.

## Map provider

- The base map is MapLibre GL JS 4.7.1 with OpenFreeMap vector tiles, from OpenStreetMap data, drawn with a custom cartoon style (`js/cartoon-style.js`).
- It is free, needs no API key and has no usage billing.
- Keep the attribution, which is already on the map and in the footer.
- The "Get directions" button opens Google Maps with the landmark's coordinates.
- To switch the base map to the Google Maps JavaScript API instead, you need a Google Cloud project with billing and an API key restricted to your domain.

## Deploying

The site is fully static, with no build step. Any of these work:
- **Netlify**: drag the folder onto app.netlify.com/drop.
- **Vercel**: run `vercel` in this folder.
- **GitHub Pages**: push the folder to a repository and enable Pages.

## Sign up and routes

- Sign-ups are saved only in the visitor's browser (localStorage key `mendez.user.v1`). There is no server and no list of users.
- Routes compare **tricycle/bukyo** (one option) and **jeep**. Which roads each one uses is an estimate from OpenStreetMap road types; there is no official route data:
  - Jeep: primary, secondary and tertiary roads.
  - Tricycle/bukyo: those plus unclassified and residential streets, service roads and tracks.
- To change this, edit `MODES` at the top of `js/routing.js`. Speeds there drive the "about X min" estimates. Fares are not shown.

## Photo credits

Photos in `images/` are from Wikimedia Commons and keep their licenses:
- Municipal hall, St. Augustine Parish, public market, Mendez Central School, Mendez-Nuñez NHS, Pedro Alegre Aure SHS, St. James Chapel and St. Augustine School: Ralff Nestor Nacor, CC BY-SA 4.0.
- Paradizoo: Ninjakeg, CC BY-SA 3.0.

Each photo's credit and link also show in the app under the picture.

## Before launch

Landmark descriptions in `js/data.js` are sample text. Replace them with verified information from the municipality. Coordinates come from OpenStreetMap; check each one against the real site.
