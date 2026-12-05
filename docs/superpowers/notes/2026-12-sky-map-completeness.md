# Sky map completeness check (December 2026)

Does the map's place data include the places local guides and clubs actually send people to? For three areas I collected the named stargazing places from club pages and local guides, then looked each one up in the shipped squares (`public/places/osm/`), the certified list (`src/map/places/certified.json`) and the raw OpenStreetMap export (`.cache/osm/`). Where a place was in the raw export but not shipped, I ran it through `osmPlace` and `nightStep` to find out why it was dropped.

"Bright: step N" means the place was dropped because its darkness step is above 4 and it has no star nights entry. Private sites and members-only club fields are listed as "members only, left out".

Checked 2026-12-05.


## St. Louis (within about 300 miles)

Sources:
- STL Mag: St. Louis Magazine, "Where to go stargazing around St. Louis" (updated March 2025), https://www.stlmag.com/culture/where-to-go-stargazing-around-st-louis/
- SLAS dark: St. Louis Astronomical Society, Dark Sky Locations, https://www.slasonline.org/observing/dark-sky-locations
- SLAS obs: St. Louis Astronomical Society, Local Observatories, https://www.slasonline.org/observing/local-observatories
- ASEM: Astronomical Society of Eastern Missouri, Places to Observe, https://sites.google.com/asemonline.org/asem/beginners-pages/places-to-observe
- NSN: Night Sky Network club pages and event listings (SLAS, ASKC, River Bend Astronomy Club, SIU Carbondale), plus the clubs' own sites (Peoria Astronomical Society, Evansville Astronomical Society, Champaign-Urbana Astronomical Society)

| Place | Source | Result |
|---|---|---|
| Francis Park, St. Louis | STL Mag | Missing: bright, step 8, no star nights (`francis-park-35n95w-w551148855`). SLAS holds free monthly nights here near first quarter. A different Francis Park in Illinois is shipped. |
| McDonnell Planetarium | STL Mag, SLAS obs | Found: `james-s-mcdonnell-planetarium-35n95w-w40701313` |
| Stacy Park, Olivette | STL Mag | Found: certified `stacy-park-urban-night-sky-place` |
| Richard D. Schwartz Observatory, UMSL | STL Mag, SLAS obs | Missing: not in OSM |
| Dr. Edmund A. Babler Memorial State Park | STL Mag, SLAS dark | Missing: bright, step 7 (`dr-edmund-a-babler-memorial-state-park-35n95w-r9917910`). SLAS holds viewing nights here every year. |
| Broemmelsiek Park and its Astronomy Viewing Area | STL Mag, SLAS dark, SLAS obs, ASEM | Missing: the park is bright, step 6 (`broemmelsiek-park-35n95w-w157435251`, 198 ha). The Astronomy Viewing Area is in OSM (way 404755385) but is too small (about 0.1 ha) and also step 6. |
| Washington State Park | STL Mag, SLAS dark | Found: `washington-state-park-35n95w-r7809660` |
| Jefferson College Observatory, Hillsboro | STL Mag, SLAS dark, SLAS obs | Found: `jefferson-college-observatory-35n95w-w1509582180` |
| Onondaga Cave State Park | STL Mag | Found: `onondaga-cave-state-park-35n95w-w546889165` |
| Meramec State Park | STL Mag | Found: `meramec-state-park-35n95w-r7793422` |
| Danville Conservation Area | SLAS dark, ASEM | Found: `danville-conservation-area-35n95w-r9086968` |
| William G. and Erma Parke White Memorial Wildlife Area | SLAS dark, ASEM | Found: `william-g-and-erma-parke-white-memorial-wildlife-area-35n95w-w709524858` |
| Whiteside Conservation Area | SLAS dark | Missing: not in OSM |
| Tower Grove Park | NSN (SLAS public events) | Missing: bright, step 8 (`tower-grove-park-35n95w-w439815368`) |
| Crow Observatory, Washington University | SLAS obs | Missing: not in OSM |
| Pattonville School District Observatory | SLAS obs | Missing: not in OSM |
| Principia Astronomical Observatory | SLAS obs | Private college campus, left out (not in OSM either) |
| Eastern Missouri Dark Sky Observers site | SLAS obs | Members only, left out |
| Powell Observatory, Louisburg KS | NSN (ASKC) | Found: `powell-observatory-35n95w-w1272926142` |
| Warko Observatory, UMKC | NSN (ASKC) | Missing: not in OSM |
| Laws Observatory, Columbia | NSN listings | Found: `laws-observatory-35n95w-n12643525949` |
| Baker Observatory, Missouri State | NSN listings | Found: `baker-observatory-35n95w-w1106499242` |
| Pere Marquette State Park, Grafton IL | NSN (River Bend) | Missing: bright, step 5 (`pere-marquette-state-park-35n95w-r9326669`). The club's star parties here are occasional. |
| Schon Park, Glen Carbon IL | NSN (River Bend) | Missing: bright, step 8 (`ray-m-schon-memorial-park-35n90w-w471578495`) |
| SIU University Farms Astronomy Observation Area, Carbondale | NSN (SIU) | Missing: not in OSM. It is used for one public star party a year, with permit-only parking. |
| Northmoor Observatory, Peoria | Peoria Astronomical Society | Found: `northmoor-observatory-40n90w-w64127916` |
| Decker-Grebner-Van Zandt Observatory, Jubilee College | Peoria Astronomical Society | Members only, left out |
| Wahnsiedler Observatory, Evansville | NSN (Evansville) | Found: `wahnsiedler-observatory-35n90w-w1443809570` |
| CUAS Observatory, Champaign | Champaign-Urbana Astronomical Society | Missing: not in OSM. The club site gives no address or coordinates. |


## Toronto

Sources:
- RASC: RASC Toronto Centre, Observing Locations, https://rascto.ca/node/242 (and its Long Sault event page, https://rascto.ca/node/583)
- Dest TO: Destination Toronto, "Where to go stargazing near Toronto", https://www.destinationtoronto.com/leisure-blog/post/stargazing-near-toronto/
- Streets: Streets of Toronto, "Five best places to stargaze near Toronto" (August 2024), https://streetsoftoronto.com/travel/five-best-places-to-stargaze-near-toronto/

| Place | Source | Result |
|---|---|---|
| Ontario Science Centre | RASC | Closed in 2024, left out |
| Bayview Village Park | RASC | Missing: too small (5 ha), and bright, step 8 |
| High Park | RASC | Missing: bright, step 8 (`high-park-40n80w-w14344414`) |
| David Dunlap Observatory, Richmond Hill | RASC | Found: `david-dunlap-observatory-40n80w-w198088069` |
| E.C. Carr Astronomical Observatory | RASC | Members only (a few public open houses), left out. Not in OSM either. |
| Long Sault Conservation Area, Clarington | RASC | Missing: not in OSM. RASC holds monthly dark-sky parties in its parking lot (members' event, non-members welcome). The spot is step 4. |
| Torrance Barrens Dark Sky Preserve | Dest TO, Streets | Found: `torrance-barrens-conservation-reserve-40n80w-r14993007` |
| Lennox and Addington Dark Sky Viewing Area | Dest TO | Found: `dark-sky-viewing-area-40n80w-n6210489917`. Its OSM name is only "Dark Sky Viewing Area". |
| Bruce Peninsula National Park | Dest TO | Found: `bruce-peninsula-national-park-45n85w-r13080574` |
| Point Pelee National Park | Dest TO | Found: `point-pelee-national-park-40n85w-r1462031` |
| Algonquin Provincial Park | Streets | Found: `algonquin-provincial-park-45n80w-r910784` |
| Long Point Eco-Adventures observatory, Turkey Point | Streets | Missing: unnamed in OSM (node 9957817216). It is a paid, ticketed program. |
| Evergreen Forest, Four Corners Algonquin, Muskoka Waterfront Retreat | Streets | Private resorts, left out |


## Tucson

Sources:
- TAAA: Tucson Amateur Astronomy Association, Night Sky Network page and event listings, https://nightsky.jpl.nasa.gov/clubs/taaa/home/ ; TIMPA site page, https://tucsonastronomy.org/?p=495
- VT astro: Visit Tucson, Astronomy, https://www.visittucson.org/things-to-do/attractions/space-science-and-technology/astronomy
- VT guide: Visit Tucson, "Stargazing adventures", https://www.visittucson.org/blog/post/stargazing-adventures-discover-tucsons-night-sky-magic/

| Place | Source | Result |
|---|---|---|
| Catalina State Park | TAAA, VT guide | Missing: bright, step 5 (`catalina-state-park-30n115w-r6619295`). TAAA holds regular public star parties here. |
| Saguaro National Park | TAAA, VT astro, VT guide | Found: certified `saguaro-national-park`, plus OSM `saguaro-national-park-tucson-mountain-district-30n115w-r5821127` |
| Agua Caliente Park | TAAA | Missing: bright, step 5 (`roy-p-drachman-agua-caliente-regional-park-30n115w-w16896789`) |
| Picacho Peak State Park | TAAA | Found: `picacho-peak-state-park-30n115w-w325284266` |
| Oracle State Park | TAAA, VT guide | Found: certified `oracle-state-park-dark-sky-park`. The OSM copy is dropped as its duplicate. |
| Juan Santa Cruz Picnic Area, Tucson Mountain Park | TAAA | Missing: OSM tags it as a picnic site, which is not a kind the export takes. Tucson Mountain Park around it is bright, step 5 (`tucson-mountain-park-30n115w-r5821128`). The picnic area itself is step 4. |
| Ironwood Picnic Area | TAAA | Found: `ironwood-picnic-area-30n115w-n359246895` |
| Ora Mae Harn District Park, Marana | TAAA | Missing: too small (14 ha), and bright, step 5 |
| Tumacácori National Historical Park | TAAA | Found: certified `tumacacori-national-historical-park-dark-sky-park` |
| Tubac Presidio State Historic Park | TAAA | Found: covered by certified `tubac` (the park itself is too small, 3 ha) |
| TIMPA observing site | TAAA | Members only, left out |
| Chiricahua Astronomy Complex | TAAA | Members only (two public nights a year, with registration), left out |
| Kitt Peak National Observatory | VT astro, VT guide | Found: `kitt-peak-national-observatory-30n115w-n13544515454` |
| Mount Lemmon SkyCenter | VT astro, VT guide | Found only as `schulman-telescope-30n115w-w221552491`. Nothing is named SkyCenter, and it shares the summit with about ten other telescope pins. |
| Fred Lawrence Whipple Observatory | VT astro | Found: `fred-lawrence-whipple-observatory-30n115w-w52218716` |
| Flandrau Science Center & Planetarium | VT astro | Missing: in OSM only as a university building, not tagged as a planetarium |
| Mt. Graham International Observatory and Discovery Park's Gov Aker Observatory | VT astro | Found: `governor-aker-observatory-30n110w-w1327711049`, `mount-graham-international-observatory-base-camp-30n110w-w1298941622` |
| Steward Observatory | VT astro | Found: `steward-observatory-30n115w-w1069425549` |
| Loews Ventana Canyon Resort | VT guide | For hotel guests, left out |


## Proposed fixes

Add to `scripts/places/osm-fixes.json` (hand-added places are always kept, whatever their step):

- Broemmelsiek Park Astronomy Viewing Area, 38.7229, -90.8148 (the OSM outline of the viewing area): ASEM's public Friday nights
- Long Sault Conservation Area, 44.0482, -78.7417 (9293 Woodley Road): RASC Toronto's monthly dark-sky parties
- Juan Santa Cruz Picnic Area, 32.2400, -111.1655: a regular TAAA public star party site
- Mount Lemmon SkyCenter, 32.4423, -110.7891 (the Schulman Telescope): the public SkyNights program
- Flandrau Science Center & Planetarium, 32.2324, -110.9477
- Warko Observatory, 39.0330, -94.5770 (Royall Hall, UMKC): ASKC public programs

Add to `src/map/places/starNights.json` (these places are already in OSM and are only dropped for being bright):

- `francis-park-35n95w-w551148855`: SLAS monthly public nights
- `tower-grove-park-35n95w-w439815368`: SLAS public nights
- `dr-edmund-a-babler-memorial-state-park-35n95w-r9917910`: SLAS yearly viewing nights
- `catalina-state-park-30n115w-r6619295`: TAAA star parties
- `roy-p-drachman-agua-caliente-regional-park-30n115w-w16896789`: TAAA star parties
- `broemmelsiek-park-astronomy-viewing-area-35n95w-hand` (once the add above exists): ASEM Friday nights

Worth adding once the location or schedule is confirmed:

- Richard D. Schwartz Observatory, UMSL: free public open houses, but the newest listing found is from 2020, and the exact building spot (near Florissant Road and Rosedale Drive) is unconfirmed
- Crow Observatory, Washington University (roof of Crow Hall): open on weeknights during semesters; no coordinates checked
- Pattonville School District Observatory: Friday viewings twice a month; no coordinates checked
- CUAS Observatory, Champaign: monthly public nights; no published address

Certified list:

- `oracle-state-park-dark-sky-park` is pinned at 32.5911, -110.579, about 14 km east of the park. TAAA's star parties use the Kannally Ranch House at 32.6097, -110.7336. This belongs in `scripts/places/certified-fixes.json`.

Broemmelsiek star nights, from ASEM's home page (https://sites.google.com/asemonline.org/asem/home): the Friday Night Open House at the Broemmelsiek Park Astronomy Area is held "every Friday night - weather permitting". It starts at 7:00 pm in winter, or at sunset in spring, summer and fall (whichever is later), and usually lasts about two hours. The Places to Observe page (https://sites.google.com/asemonline.org/asem/beginners-pages/places-to-observe) also gives every Friday night, weather permitting, with club and visitors' telescopes used for public viewing. Neither page says how a cancellation is announced.


## Follow-up: star nights facts and drop list (2026-12-05)

All five OSM ids below exist in `.cache/osm/us-places.geojsonseq` (one line each, names match).

| Id | Club | Public nights (as the page says) | Source | Recent / upcoming |
|---|---|---|---|---|
| `francis-park-35n95w-w551148855` | St. Louis Astronomical Society | Monthly, Wednesday 7:00 to 9:30 pm, on a night near the first-quarter Moon; cancelled for poor weather or sky. Set up at Tamm Ave. and Itaska St. | https://nightsky.jpl.nasa.gov/events/slas718/121547/ | 14 Oct 2026 (cancelled); listings run through 2026 |
| `tower-grove-park-35n95w-w439815368` | St. Louis Astronomical Society | Saturday telescope viewing, 7 to 10 pm, at the Stone Shelter; no schedule stated; cancelled for bad weather | https://nightsky.jpl.nasa.gov/events/slas718/119739/ | 25 Jul 2026; 23 May 2026 (cancelled) |
| `dr-edmund-a-babler-memorial-state-park-35n95w-r9917910` | St. Louis Astronomical Society | One-off events at the Monument Area outreach site; no schedule stated | https://nightsky.jpl.nasa.gov/events/slas718/124218/ | 8 Aug 2026 (Perseids); 9 May 2026 |
| `catalina-state-park-30n115w-r6619295` | Tucson Amateur Astronomy Association | Star parties on listed dates, no schedule stated; park fee applies | https://nightsky.jpl.nasa.gov/club/taaa/events/127897/ | Fri 11 Dec 2026, 6 to 8 pm; also 17 Apr 2026 |
| `roy-p-drachman-agua-caliente-regional-park-30n115w-w16896789` | Tucson Amateur Astronomy Association | Star parties on listed dates, no schedule stated | https://nightsky.jpl.nasa.gov/club/taaa/events/127898/ | Sat 26 Dec 2026, 6 to 8 pm; also 6 Feb and 18 Apr 2026 |
| Juan Santa Cruz Picnic Area (add) | Tucson Amateur Astronomy Association | Star parties on listed dates, no schedule stated | https://nightsky.jpl.nasa.gov/events/taaa/120922/ | 12 Dec 2025; a 9 May 2026 listing was seen in search results |
| Long Sault Conservation Area (add) | RASC Toronto Centre | Monthly dark-sky parties in the parking lot (undated page; the event page is from 2014: first clear night of a set window, free, members' event with non-members welcome) | https://rascto.ca/node/242 , https://rascto.ca/node/583 | None found for 2025 or 2026. RASC Toronto's 2026 city star parties were at Long Branch Park, Bayview Village Park and Millennium Square. |
| Warko Observatory (add) | Astronomical Society of Kansas City | Clear Friday nights, May through October, plus special events; free | https://www.askc.org/warko | 2026 public schedule posted |

Websites checked (status 200 after redirects, right organization): https://www.askc.org/ (ASKC), https://flandrau.org/ (Flandrau Science Center & Planetarium), https://skycenter.arizona.edu/ (Mount Lemmon SkyCenter), https://www.cloca.com/long-sault (Central Lake Ontario Conservation Authority, Long Sault CA, 9293 Woodley Rd).

Shipped observatory pins within 300 m of the Mt. Lemmon SkyCenter (Schulman Telescope at 32.4423, -110.7891):

- `schulman-telescope-30n115w-w221552491` Schulman Telescope (the SkyCenter's own telescope)
- `1-0-meter-telescope-i52-30n115w-w221552493` 1.0 meter Telescope (I52)
- `1-5-meter-telescope-g96-30n115w-w221552492` 1.5 meter Telescope (G96)
- `dharma-endowment-foundation-telescope-deft-30n115w-w1091147113` Dharma Endowment Foundation Telescope (DEFT)
- `lemmonsan-optical-astronomy-observatory-loao-30n115w-w221552496` Lemmonsan Optical Astronomy Observatory (LOAO)
- `manner-telescope-30n115w-w221552751` Manner Telescope
- `mount-lemmon-observing-facility-mlof-30n115w-w221552505` Mount Lemmon Observing Facility (MLOF)
- `owl-4-30n115w-w1091147111` OWL-4
- `phillips-telescope-30n115w-w221552497` Phillips Telescope
- `pomenis-astrograph-30n115w-w1091147105` Pomenis Astrograph

Toronto mis-tagged observatories: `dbs-security-solutions-ltd-40n80w-n7457099211` (DBS Security Solutions Ltd.), `bicentennial-house-40n80w-w8033844` (Bicentennial House).
