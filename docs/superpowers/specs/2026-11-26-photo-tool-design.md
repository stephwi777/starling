# Photo star finder design

Date: 2026-11-26. Status: approved by the user on 2026-11-26; mockups approved 2026-12-02.

**Update 2026-12-03 (the user):** Starling stays an unpublished class project, and this tool will be shown by running Starling on the user's computer (`npm run dev`), not from the live GitHub Pages link. So the go-between is a small helper inside Starling's own dev server instead of a Cloudflare Worker, there is no per-visitor limit, and emailing astrometry.net is optional. The sections below are updated to match.

Tile: id `photo`, name "Photo star finder", line "Share a night photo and we'll name what's in it.", route `/tools/photo`.



## Why

People take night photos and wonder what they caught. The user wants them to share a photo and get it back with everything in it named, the constellation lines traced right on their own picture. The reactions the user wants: "wow, I want to save this image," and "I want to upload more because I'm curious."



## Who it's for

- **Space fans and the sky-curious** who snapped a phone photo of the stars, on a trip or in the backyard, and want to learn a little about what's in it. This is the main case.
- **Photographers** curious what they captured in a wide night shot or a telescope picture.

Most photos will be wide phone or camera shots of bright constellations, so the page is designed for them first. Telescope photos still work (astrometry.net handles them), but they don't shape the layout.



## Goals

- Share a photo in one step: choose it, drop it, or paste it.
- Say plainly, before anything is sent, that the photo goes to astrometry.net's servers, and give an easy "Not now".
- Give back the visitor's own photo with constellation lines and names drawn on in Starling's style, plus a plain list of what's in it with one friendly line each.
- **Save picture**: a download of their photo with the lines baked in, worth keeping and sharing.
- Make trying another photo one tap away, and let people with no photo try sample photos.
- Accessible first (see "Accessibility").



## Non-goals

- **Real-time pointing at the sky.** That is Phone sky view (the user first pictured this tool in real time, then agreed it belongs there).
- Keeping photos: no gallery, no accounts, no shareable result links (those would mean storing photos).
- Spotting satellites, meteors, planes or star trails in a photo.
- Science output for astrophotographers (FITS files, WCS downloads). Advanced mode shows a few numbers; nothing more.
- Editing or enhancing photos.



## Anti-goals

- **Hiding the upload in small print.** remove.bg puts its terms in tiny type under the button; Starling says it in normal text, before sending.
- astrometry.net's own look: a technical form with "Advanced Settings", green circles and tiny labels on the result.
- A spinner with no words, or a wait that makes people think it broke.
- Making people feel their photo was bad when it can't be solved.
- A dashed "drop zone" outline, glass panels, or a busy page.



## Approaches

1. **astrometry.net through a small Starling helper (picked by the user).** The browser shrinks the photo (which strips its hidden location data) and sends it to a small helper inside Starling's own dev server (`npm run dev`), which holds the user's secret astrometry.net key and passes the photo on. (A Cloudflare Worker was planned first; dropped on 2026-12-03 because the tool is only run locally.) Starling draws its own lines on the answer. Works on nearly any photo, and is the user's original idea. Costs: the photo leaves the device for a service with no published privacy policy; a wait of about one to several minutes; it relies on astrometry.net's free service.
2. **Starling solves the photo itself, in the browser.** Find bright dots in the photo and match their pattern against Starling's star list. Private, instant and free, but the hardest to build, and it would fail on zoomed-in photos and more often overall.
3. **Both: 2 first, then 1 when needed.** Private for most phone photos, still handles hard ones; the most work.

A fourth idea, dragging a star chart over the photo until the stars line up, was dropped: fiddly on phones and hard without a mouse or touch.

The user picked approach 1, with the page's steps built so approach 2 can slot in later as a private first try (turning it into approach 3) without a redesign.



## How it works

1. **Choose.** The visitor picks, drops or pastes a photo. Nothing is sent yet.
2. **Read and shrink, in the browser.** Starling reads the photo's capture time and camera lens details (focal length) from its hidden data, never its location, and keeps them only in the page. It draws a smaller copy (longest side about 2000px, JPEG), which drops all hidden data, including GPS location.
3. **Ask.** The visitor sees their photo and the plain upload note, then presses **Find the stars** or **Not now**.
4. **Send.** The browser sends the small copy, and a field-of-view hint worked out from the lens details when known, to Starling's helper. The helper logs in to astrometry.net with the user's key and uploads it with `publicly_visible=n`, `allow_commercial_use=n`, `allow_modifications=n`, and the scale hint when there is one (hints make solving much faster).
5. **Wait.** The browser asks the helper every few seconds how it's going. The helper checks the submission, then the job.
6. **Answer.** When the job succeeds, the helper returns the sky position data (the WCS, including the lens-bend terms for wide lenses), the list of named objects with their pixel positions, the center, field width and rotation. When it fails or passes about 10 minutes, it says so.
7. **Draw.** In the browser, Starling turns its own constellation lines and stars into positions on the photo using the WCS, and draws them over the **original** photo (the full-size one never left the device). If the photo's time is known, it adds the Moon and planets with astronomy-engine.



## The page

A regular information page: Starling's header and footer, the 1120px column, no sky band, solid rounded cards on the softened palette, separated by fill only. One yellow button per screen. The page moves through four states in place (no new routes), and focus moves to each new state's heading.

### 1. Start

```
Photo star finder
Share a night photo and we'll name what's in it!

┌──────────────────────────────────────────┐
│        (icon well: photo with stars)      │
│          [ Choose a photo ]  ← yellow     │
│      or drop it here · or paste it        │
└──────────────────────────────────────────┘
  Your photo is sent to astrometry.net, a free science service,
  to find its stars. We'll ask before anything is sent.

No photo handy? Try one of ours
 [ sample 1 ]  [ sample 2 ]  [ sample 3 ]

What works best
 ◌ Lots of stars: Night mode on phones helps
 ◌ A steady shot, so stars are dots, not streaks
 ◌ Mostly sky. Trees and roofs at the edges are fine
```

- **Sample photos** (idea from remove.bg's "No image? Try one of these") open a stored result instantly. Nothing is uploaded: their answers are saved in the site ahead of time. They let people see what the tool does before deciding to share their own photo.
- "or drop it here" shows only on computers; pasting works everywhere it's supported.

### 2. Ask before sending

```
┌──────────────────────────────────────────┐
│  [ the visitor's photo, small ]           │
│                                           │
│  Before we look                           │
│  To find the stars, Starling sends a      │
│  smaller copy of this photo to            │
│  astrometry.net, run by the Canadian      │
│  Astronomy Data Centre. They keep it on   │
│  their servers, and we can't delete it    │
│  for you. We remove the photo's location  │
│  first. Best with photos of just sky.     │
│                                           │
│  [ Find the stars ]   Not now             │
└──────────────────────────────────────────┘
```

The button press is the consent. "Not now" returns to Start with the photo cleared. Wording is a draft; the user edits copy.

### 3. Waiting

```
┌──────────────────────────────────────────┐
│  [ the visitor's photo, dimmed, with a    │
│    few soft twinkles over it ]            │
│                                           │
│  Looking for star patterns…               │
│  ✓ Sent   ● Waiting in line   ○ Matching  │
│  This usually takes 1 to 3 minutes.       │
│  1:12                                     │
│                         Stop looking      │
└──────────────────────────────────────────┘
```

- Three plain steps that follow the helper's real status, plus a quiet elapsed-time count, so people can see it hasn't stalled.
- The browser tab title changes to "Found your stars! | Starling" when done, so people can wander off and come back.
- "Stop looking" stops asking and returns to Start. The photo stays on astrometry.net's side, and the page doesn't pretend otherwise.

### 4. Result

```
┌──────────────────────────────────────────┐
│  [ the visitor's photo, full width ]      │
│     soft teal lines, rounded name labels  │
│                       ( Lines on ◉ )      │
└──────────────────────────────────────────┘
  Your photo shows a patch of sky about 60° wide, around Orion.

  In your photo
  ◌ Orion · the Hunter. Look for his belt of three stars!
  ◌ Betelgeuse · a red giant, one of the biggest stars we can see
  ◌ The Pleiades · a tiny dipper-shaped star cluster
  ◌ Jupiter · the brightest dot in your photo

  [ Save picture ]   Try another photo
```

- **The photo comes first.** Lines and names are drawn in Starling's style, never covering each other (labels nudge apart; lower-rank names hide when crowded). The **Lines** switch shows the plain photo.
- **"In your photo"** groups constellations, then named stars, then planets and the Moon, then sky treasures (clusters, galaxies, nebulae). Each row has an icon well, the name, and one line from Starling's existing catalog hints. Tapping a row lights that object up on the photo; tapping a label on the photo highlights its row.
- **Planets and the Moon** need the photo's capture time. If it's missing (many apps strip it), a quiet line offers "When did you take it? Add the date to see planets" with a date-and-time field. A wrong clock just means no planets, never a wrong label: a planet is only shown if it falls on a bright dot astrometry.net detected.
- **Save picture** (the one yellow button) saves the full-size photo with the lines and names baked in and a small Starling mark in a corner. On phones that support it, it opens the share sheet so the picture can go straight to Photos or a friend; elsewhere it downloads a file.
- **Try another photo** returns to Start.
- **Advanced mode** (Starling's existing Hobbyist/Advanced switch) adds a small label/value block: center RA/Dec, field width, rotation, and pixel scale.
- A credit line under the result: "Star positions found by astrometry.net."

### When it can't find the stars

```
  We couldn't match the stars in this one
  It happens a lot with night photos! It usually means:
   ◌ Too few stars showed up (try Night mode, or a longer exposure)
   ◌ The stars are streaks instead of dots
   ◌ Clouds, haze, or a lot of ground in the picture
  [ Try another photo ]
```

Other failures get their own plain sentence: the service is busy or down ("astrometry.net isn't answering right now. Try again in a little while."), the file isn't a photo, or the visitor is offline.



## Data sources, licenses and limits

| Source | Used for | License / terms | Limits |
|---|---|---|---|
| **astrometry.net** (nova.astrometry.net), run by the Canadian Astronomy Data Centre (NRC Canada), funded by NSF, NASA and NSERC | Solving the photo: WCS, named objects with pixel positions | Free service; no published usage terms, rate limits or privacy policy. Uploads default to CC BY 3.0; Starling sets no commercial use and no modifications. Software is GPL v3 (not used in the browser, so no effect on Starling's code). | No published solve times; forum reports from under a minute to several minutes; jobs stop after about 10 minutes of work. Fair queue picks among accounts. Accepts JPEG, PNG, GIF, FITS. No CORS header (checked 2026-11-26), so a browser can't call it directly. File downloads need a `Referer: https://nova.astrometry.net/api/login` header, which the helper can send and a browser can't. The site now shows "I am a human" checks to bots on its web pages and says it is "hammered" by scrapers. |
| **Starling's helper** (a small add-on to the Vite dev server in `vite.config.js`) | Holds the API key, passes photos through, reports status | Starling's own code, no new package | Runs only while `npm run dev` is running; not part of the GitHub Pages build. Must not store photos. |
| **Starling's catalogs** (`src/sky/catalog/`), or the Star dome's larger star list once built | Constellation lines, star names, friendly one-line hints | Already in Starling | About 300 named stars today; constellation lines for all 88 |
| **astronomy-engine** (MIT) | Moon and planet positions for the photo's time | Already in Starling | None |

**Emailing astrometry.net is optional** (decided 2026-12-03). Their API help page invites people to "integrate our service into your own website" and lists no permission step, and a class project sends only a handful of photos. The email was only needed for a public site with many visitors sharing one account. What the user does need: a free account at nova.astrometry.net and its API key (from My Profile), every upload showing under that account.



## The helper

- A small add-on to Vite's dev server (a plugin in `vite.config.js` that adds two routes while `npm run dev` runs), written in plain Node with its built-in `fetch`. No new package and no new account besides astrometry.net.
- Two calls: **send a photo** (returns a ticket) and **check a ticket** (returns the step, and the answer when done). The page talks only to these two calls, so a Cloudflare Worker could replace the helper later without changing the page.
- **The key stays secret.** It lives in a file `.env.local` on the user's computer as `ASTROMETRY_KEY` (no `VITE_` prefix, so Vite never puts it in the browser code or the GitHub Pages build). `.gitignore` already ignores `*.local`, so the file never reaches GitHub (checked with `git check-ignore`, 2026-12-03). The file exists with an empty `ASTROMETRY_KEY=` line, and the user pastes the key in themself, never into chat.
- Sends the `Referer` header astrometry.net asks for when downloading result files.
- Accepts only images up to a few MB, one photo at a time. No hourly limit: only the user uses it.
- Keeps no copy of photos; it keeps only what it needs to answer "check a ticket", in memory.
- **On the live GitHub Pages site** there is no helper, so the page keeps the sample photos and the tips, and the upload card says plainly: "Sharing your own photo works when Starling runs on a computer with its photo helper." The Choose button is left out there, so nobody picks a photo that can't be sent. (Claude's call.)



## Privacy

- Nothing leaves the device until the visitor presses **Find the stars**, after reading the plain note.
- The copy that's sent is a fresh, smaller image, so it carries no location, camera serial or other hidden data. The capture time and lens details are read in the browser and never sent (only a field-width number derived from the lens is sent).
- Photos are uploaded as not public. astrometry.net still keeps them, Starling can't delete them, and there's no published privacy policy. The note says this honestly.
- The note suggests sky-only photos, since faces and homes would be kept too.
- Starling stores nothing: no photo, no result, nothing in `localStorage`. Leaving the page forgets it all.
- The Credits page gains astrometry.net, and the About page's privacy wording (if any) mentions this tool.



## Accessibility

Checked against Starling's accessibility-first list:

- **Text for every visual:** the "In your photo" list is the full text version of the drawing. The drawn photo's alt text is written from the result ("Your photo, with lines drawn for Orion and Taurus"). Steps in the waiting card are words, not just dots.
- **Not color alone:** lines and labels both name things; the waiting steps use ✓ / ● / ○ shapes plus words.
- **Keyboard:** the choose button is a real file input behind a styled label; drop and paste are extras, never the only way. Rows in the list are buttons. The Lines switch is a real button with `aria-pressed`.
- **Screen readers:** waiting updates go to a polite live region, only when the step changes (not every second of the timer). Focus moves to each new state's heading.
- **Touch targets** at least 44px; the result photo fits the screen width, and the list stays readable at 200% zoom.
- **Plain words** in Hobbyist mode; numbers only in Advanced.
- **Reduced motion:** the waiting twinkles and the highlight pulse stop.
- **Red light:** lines and labels use theme tokens, so the on-screen drawing follows red light. The saved picture always uses the normal colors, so it looks right later.



## References

- **remove.bg** (captured 2026-11-26): one big upload button, "or drop a file, paste image or URL", and "No image? Try one of these" sample pictures. Borrowed: samples and paste. Not borrowed: terms in small print under the button.
- **nova.astrometry.net** (captured 2026-11-26): a plain technical upload form (file/url radio buttons, file-type list, "Advanced Settings"). Shows what to avoid in tone. Its result pages now sit behind an "I am a human" check, so they weren't captured; the user may send a screenshot.
- **AstroBin** blocks automated visits (Cloudflare). Its plate-solved image overlays are a known reference; the user may send a screenshot.
- **Apple Weather and Finch** (from the user's earlier screenshots): calm contained cards, icon wells, tactile yellow button, plain one-line meanings.
- **Star dome tool spec** (`2026-11-26-chart-tool-design.md`): Starling's look for constellation lines and labels, and the larger star list this tool can share.



## Decided with the user

- Who it's for and what they get back (see "Why" and "Who it's for").
- Approach 1 now, built so approach 2 can be added later as a private first try.
- Real-time pointing belongs to Phone sky view.
- The result: the photo with lines, an "In your photo" list, Save picture, Try another photo.



## Proposed by Claude (the user can change these)

- Sample photos, the "What works best" tips, and the "can't find the stars" help.
- The four-state page and the three-step waiting card.
- Reading capture time and lens in the browser for planets and a speed hint.
- The Starling mark on saved pictures, and the share sheet on phones.
- Advanced mode's numbers.



## Settled after the builder check (Claude's calls, the user can change these)

- **Order of work.** Mockups came first and are approved. The page and **sample photos** can be built without the helper (their results are stored in the site); the helper and the real upload come next, once the user has made the astrometry.net account. (Updated 2026-12-03: no email to wait for.)
- **No Worker for this tool** (updated 2026-12-03). The tool runs on the user's computer, so it uses the dev-server helper above. The Cloudflare Worker planned for 7Timer and the cloud grid is unaffected.
- **The Star dome comes first for the look.** Lines and labels follow the Star dome's approved style; until that's settled, the mockup uses a simple version of it. The tool starts with the current catalog and picks up the dome's larger star list when it exists. Lines only on the photo at first; the dome's constellation drawings are shown as an option in the mockup for the user to judge.
- **Where the list comes from.** astrometry.net's list of named objects leads, so telescope photos aren't left empty. Each name is matched to Starling's catalog for its friendly line; objects Starling doesn't know get a plain line by type (for example "a galaxy far beyond our own"). Constellations come from Starling's own lines that cross the photo.
- **iPhone HEIC photos.** The page accepts whatever the browser can open. iPhones hand over a JPEG when picking from Photos, and Safari opens HEIC. Where a browser can't open a HEIC file, a plain message says so and suggests saving it as a JPEG. No decoder package.
- **Moon and planets.** The time zone comes from the visitor's saved Starling place (it stays in the browser), and the photo's location is never read. Planets barely move in a few hours, so a time-zone guess doesn't matter for them; the Moon moves about its own width an hour, so it is shown only when it lands on a bright spot astrometry.net found. That needs the list of detected dots, which the helper fetches along with the answer. Planets get the same check.



## Open questions for the user

1. ~~Sample photos~~: settled 2026-12-03, **public-domain photos** (the user's pick). Three are needed, matching the approved mockup: a phone-style wide shot of Orion, a wide shot with planets (or the Milky Way if none fits), and a close-up of the Pleiades. The builder finds candidates (e.g. NASA, or Wikimedia Commons files marked public domain or CC0), shows them to the user, and asks before downloading; each is solved once with astrometry.net and its answer stored in the site.
2. ~~Emailing astrometry.net~~: settled 2026-12-03, optional for a class project (see "Data sources").



## Mockup decisions

Mockups: `mockups/tool-photo.html` + `tool-photo.jsx`. Approved by the user on 2026-12-02 after two rounds.

- **Round 1** (all eleven frames) was liked as a whole. Its one problem: the "In your photo" list of rows with a line each ran long and spilled down the page.
- **Round 2 (approved):** the list became one card at the top that explains whatever was tapped (it starts on the planet, or else the main constellation), plus every object as a short tappable name, grouped into Planets, Constellations, Named stars and Sky treasures. Constellation names are teal and sky treasures lilac, matching their labels on the photo. Names are at least 44px tall. Tapping a name lights it up in the photo and fills the card. The round 1 rows stay in the sheet as frame 4b.
- **What works best:** the three tips are spread evenly down the card so it fills the height beside the upload card.
- **Plain glowing labels or rounded pills on the photo:** frames 4 and 5. The user approved everything without picking, so the builder uses plain glowing labels (frame 4, the Star dome's style).



## Left to the builder

The helper's exact routes and ticket storage, the polling interval, how labels avoid each other, the exact image size sent, the EXIF reader (small hand-written reader preferred over a new package; ask the user before adding one), how the WCS lens-bend terms are applied, sizes and spacing, and the mockup's exact wording (the user edits copy).
