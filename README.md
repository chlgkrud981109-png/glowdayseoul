# Glow Day Seoul

A two-minute planner for a one-day K-beauty itinerary in Seoul — for English-speaking
visitors who want personal colour, a head spa, nails, an Olive Young run, makeup and a
profile photo in one day, in the right order, without speaking Korean.

**This is a planner, not a booking agency.** It gives the day, the recommended salons and
a copy-paste Korean booking message that asks the salon for its price. The visitor sends
the message, gets the quote, and pays the salon directly.

## Live

- https://glowdayseoul.pages.dev — Cloudflare Pages project `glowdayseoul`. A push to
  `main` deploys it through `.github/workflows/deploy.yml`.
- https://glowdayseoul.pages.dev/guides/ — Traveler Guides (SEO):
  `/guides/seoul-kbeauty-day-itinerary` and `/guides/how-to-book-seoul-salons` (see below).

### Deploying

The workflow is kept as a template in `deploy/github-workflow.yml`. Copy it to
`.github/workflows/deploy.yml` in the repository (GitHub's web editor or any client with the
`workflow` scope — the GitHub connection that pushed this repo cannot create workflow files).
After that, a push to `main` runs the content preflight, stages the eight site files into
`dist/`, and publishes them with `wrangler pages deploy`. It needs one repository secret:

| Secret | What it is |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | Cloudflare API token, Account → Cloudflare Pages → Edit (saved in Ha-gyeong's vault as `CLOUDFLARE_PAGES_TOKEN`) |

Without the secret the deploy step is skipped and the run stays green, so a missing secret
never fails a push. To publish from a machine by hand instead:

```bash
CLOUDFLARE_API_TOKEN=... npx wrangler pages deploy . --project-name=glowdayseoul --branch=main
```

or upload the eight files in the Cloudflare dashboard (Workers & Pages → glowdayseoul →
Create deployment).

A note on the other route: Cloudflare's own “Connect to Git” for Pages needs a GitHub
sign-in inside the Cloudflare dashboard, which this project has not been through. The
Actions workflow above gives the same result — push to `main`, site updates — without it.

### Analytics

Page views are measured with Cloudflare Web Analytics (cookie-less, no consent banner
needed). The beacon snippet is in `index.html` in the `<head>`:

```html
<script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "95b557c5a6494ba5a7d899fe20c82659"}'></script>
```

It belongs to Web Analytics site `glowdayseoul.pages.dev`
(id `4beeccf5e42c442eb550a10cafe0398d`). Because the snippet lives in the HTML, it survives
every direct upload. Do **not** also turn on the Pages project's own Web Analytics
setting (Workers & Pages → glowdayseoul → Settings), or every visit gets counted twice.

## Stack

Plain HTML, CSS and JavaScript. No framework, no build step, no runtime dependency.
Anything that looks like a build (bundling, transpiling) is deliberately absent so the site
can be edited in five minutes in any text editor.

```
index.html   markup, static copy (compact hero + quiz, why-this-order flow, picks shell, pricing, FAQ)
style.css    design system: cream #F7F2EB · espresso #1E1916 · terracotta #A9604F
data.js      the 40 venues, categories, show-this cards, DM templates, tips
app.js       quiz state, schedule engine, plan render, DM builder, filters, tracking
guides/      Traveler Guides (SEO article pages): guide.css, guide-track.js,
             index.html, seoul-kbeauty-day-itinerary.html, how-to-book-seoul-salons.html
functions/   Pages Functions: /api/track (funnel events → KV) and /api/stats (daily counters)
og-image.png 1200×630 share card
robots.txt   allow crawling, disallow /api/, points to sitemap.xml
sitemap.xml  /, /guides/, and the two guide URLs (clean URLs, no .html)
tools/       verification and screenshot scripts (not deployed)
```

## Traveler Guides (SEO)

Two static English guide pages, built from the same `style.css` tokens plus
`guides/guide.css`, to catch organic search for travellers planning a K-beauty day:

| URL | Target queries |
| --- | --- |
| `/guides/seoul-kbeauty-day-itinerary` | Seoul K-beauty day itinerary · order of personal colour, head spa, nails · Seongsu vs Hongdae vs Myeongdong vs Gangnam beauty |
| `/guides/how-to-book-seoul-salons` | how to book a Korean beauty salon without Korean · Seoul hair salon Instagram DM template · personal colour booking Korea foreigners |

- Clean URLs are canonical (`/guides/<slug>`, no `.html`); the `.html` files sit in
  `guides/` and Cloudflare Pages redirects `/guides/<slug>.html` to the clean URL.
- Each guide carries `<title>`, meta description, canonical, Open Graph/Twitter tags,
  and JSON-LD: `Article` + `BreadcrumbList` + `FAQPage` (the visible FAQ matches the schema).
- All counts and product facts come from `data.js` and `app.js` (40 salons: 10 per
  neighbourhood; 32 online booking pages; 39 verified Instagram handles; 8 Instagram-DM-only;
  FUSS Seongsu with no confirmed Instagram; durations and the six-stop order; pace settings;
  Olive Young and prep tips). No salon price is printed — every guide says "Price in DM".
- `guides/index.html` (`/guides/`) is the small hub, linked from the main page's site nav and
  footer as "Traveler Guides". The two guides cross-link to each other.
- CTAs to the planner carry `utm_source=seo&utm_medium=organic&utm_campaign=guide_itinerary`
  (or `guide_booking`, `guides_hub`); `app.js` keeps `utm_*` in `sessionStorage` and attaches
  it to every funnel event.
- `guides/guide-track.js` posts one `page_view` (with `path`, referrer host, `utm_*`, and
  `qa: true` when `navigator.webdriver`) to `/api/track`, so guide traffic shows in
  `/api/stats` breakdowns (`page_view.path`, `page_view.utm_campaign`, `page_view.utm_source`).
- When staging `dist/`, copy the whole `guides/` folder (see the workflow template).

## Editing content

- **A venue** — `data.js` → `venues`. Each entry has `hood`, `cat`, `name`, `ko` (Korean
  name, used only inside the DM and show-this cards), `ig` (verified Instagram handle, or
  `null`), `price` (`[low, high]` in KRW, `[value, null]` = "from", `null` = price on
  request), `bookingUrl` (optional — the salon's own online booking page: Fresha, Naver
  Booking, Creatrip, or its official booking page), `station` (short walk line, e.g.
  `Sinsa Exit 8`), `note` (one punchy line, ten words at most — it is the whole card in
  the picks list). Unlike `price`, `ig` and `bookingUrl` **are** rendered: the venue card
  links to the handle and to `Book`, and the unlocked kit puts `Open Instagram`
  (`https://ig.me/m/<handle>`, Instagram's click-to-DM link) and `Book` right beside each
  stop's `Copy Korean DM` button.
- **A category's line** — `data.js` → `categories` → `why` (why it sits there in the day)
  and `tip` (the one thing to do at the counter). Both are kept to one short sentence
  because they render inside the timeline.
- **A show-this card** — `data.js` → `cards`. Korean line in `ko`, English meaning in `en`.
- **A booking DM** — `data.js` → `dm`, per category. Tokens: `{venue}` (Korean name),
  `{venueEn}`, `{name}`, `{date}`, `{time}`, `{party}`.
- **Prices** — `data.js` prices are KRW from public listings and are **never rendered**.
  They only rank rooms against the level the visitor picks, at `RATE = 1400`. Every price
  surface says "Price in DM", and each booking DM template asks for the course price.

## Rules the code keeps

1. **English UI only.** Korean appears in exactly two places in the app: the booking DM templates and the
   show-this cards. Every element that may contain Korean carries `data-ko`, and
   `tools/verify.py` fails the build if Hangul shows up anywhere else. On the Traveler Guides
   pages, Korean appears only inside the Korean DM template and the show-this Korean lines,
   each marked `lang="ko"`; the rest of each page is English.
2. **Recommended picks, not paid placements.** Every venue surface says so, with the check date. Nothing here claims there will never be a booking link — only that no one paid to be listed.
3. **No silent claims.** A venue without a confirmed Instagram handle says
   "Instagram unconfirmed"; no salon price is printed anywhere — the timeline, the venue
   cards and the picks all say "Price in DM", and every DM template asks the salon to
   confirm its course price.
4. **Nothing reaches another person.** No booking, no message, no email is sent from the app.

## Ordering engine

`ORDER = color → headspa → nails → (lunch) → oliveyoung → makeup → photo`

- Personal colour first because every later colour decision uses the result; head spa before
  makeup because steam and water undo a finished face; makeup and the photo studio last.
- Lunch is inserted before the first of Olive Young / makeup / photo, and only when the day
  has three or more activities.
- Pace sets the start time and the buffers: slow 10:30 / 30 min, balanced 9:30 / 20 min,
  packed 9:00 / 10 min.
- Venue selection enumerates the two picks per category (up to 32 combinations) and chooses
  the priciest combination that still fits the chosen level, so the plan uses the level
  rather than underspending it. `Luxury` takes the top combination. The level is a word
  (Casual / Standard / Premium / Luxury) — no amount is shown to the visitor.

## Free preview vs full kit

- Preview: the whole day with times, the first two stops with salons, two show-this cards,
  Olive Young notes.
- Full kit (beta $0, $4.99 at launch): every stop's salons, the DM builder
  (name/date/time/party → Korean message + English translation), all eight cards, the
  booking checklist and prep notes. Unlocks on the device after an email is entered; no
  network call, no account, nothing charged.

## Sharing a day, and getting there

- **The day is a link.** `?hood=&services=&budget=&pace=&comfort=` opens the same plan on any
  phone, with no account and no quiz first. A link only ever carries the five answers; a link
  wins over the saved day on that device (`localStorage: gds.v1`), and building a day rewrites
  the address bar, so refresh keeps it. `utm_*` parameters already on the URL ride along.
- **Naver Map next to Google Maps.** Seoul walking directions are Naver's; Google stays for
  pins and desktops. Search is `map.naver.com/p/search/<Korean name> <Korean hood>`.
- **Show driver** opens a full-screen card with the salon's Korean name, the nearest station
  and the neighbourhood in type a taxi driver can read from the front seat, plus an English
  name line so the visitor knows which salon they are looking at. It requests a screen wake
  lock while open, so the phone does not sleep on the passenger seat.

## Analytics

Two layers, both cookie-less and both invisible in the visitor UI:

1. **Page views** — Cloudflare Web Analytics (see above).
2. **Funnel events** — `app.js` posts a small JSON payload to `POST /api/track`
   (`functions/api/track.js`), which writes one KV entry per event into the
   `GDS_KV` namespace (`glowdayseoul-funnel`). `GET /api/stats`
   (`functions/api/stats.js`) aggregates those entries into counters.
   - Events: `page_view`, `quiz_start`, `quiz_step`, `plan_built`, `kit_unlocked`,
     `dm_copied`, `dm_clicked`, `salon_link_clicked`, `map_clicked`,
     `driver_card_opened`, `share_link_copied`, `plan_copied`, `card_opened`,
     `plan_from_url`, `restart`.
   - Stored dimensions: `hood`, `cat`, `kind` (google/naver/instagram/instagram_dm/booking),
     `name` (venue), `budget`, `pace`, `comfort`, `services`, `stops`, `step`, `via`, `card`,
     `ref` (referrer host only), `path` (page path, no query), `utm_source`, `utm_medium`, `utm_campaign`. No IP, cookie,
     email or user agent is stored, and automated browsers (`navigator.webdriver`) are
     flagged `qa` and not counted. The two guide pages send `page_view` too (path +
     utm), so `page_view.path` / `page_view.utm_campaign` show which guide drives planner visits.
   - KV layout: key `e:<KST date>:<base36 ms>:<4 random chars>`, value = one JSON event.
     Append-only, so concurrent visitors never overwrite each other's counts.
   - Read: `https://glowdayseoul.pages.dev/api/stats?days=7` (1–60 days, ending today in
     Asia/Seoul) or `?day=2026-12-23`. The JSON has `funnel`, `totals`, `by_day`, and
     `breakdowns` (e.g. `plan_built.hood`, `dm_copied.cat`, `salon_link_clicked.kind`,
     `map_clicked.kind`, `driver_card_opened.name`). `qa_*` probe events are ignored.
   - `/api/*` is not linked from the UI; it is `noindex` (header + `robots.txt`).
   - `utm_source` / `utm_medium` / `utm_campaign` are read on load, kept in `sessionStorage`,
     and attached to every event. Events also go to `window.dataLayer` and a 120-entry
     local ring buffer (`localStorage: gds.events`) — never blocking the UI. On a `file://`
     preview nothing is sent over the network.
   - The KV namespace `glowdayseoul-funnel` (id `59ffce8e45bd4fd094f96ad31542ef5c`) is bound as
     `GDS_KV` on both the production and preview environments of the Pages project.
   - Smoke test: `curl -X POST https://glowdayseoul.pages.dev/api/track -H 'Content-Type: application/json' -d '{"event":"qa_check"}'`
     then `curl 'https://glowdayseoul.pages.dev/api/stats?days=1'` (the `qa_check` entry is stored but not counted).

## Salons: verified links (2026-12-23)

All 40 venues carry at least one verified link: 39 verified Instagram handles (`ig`, from the
salon's own site, booking page or official channel) and 32 official booking pages
(`bookingUrl`). `FUSS Seongsu` has no single confirmed Instagram account, so it shows
"Instagram unconfirmed" and links to its Creatrip booking page. Eight salons have a verified
Instagram handle but no online booking page (DM only): ColorLover, Moatte, 5x5 Nail Studio,
AFOV Nail, Colour of You, COLOR HOLIC, Hyoir, UNISTELLA.

## Deploying by hand

Stage `dist/` with the site files plus the whole `guides/` folder:

```bash
rm -rf dist && mkdir -p dist
tar -cf - index.html style.css app.js data.js og-image.png robots.txt sitemap.xml _headers guides | tar -xf - -C dist
CLOUDFLARE_API_TOKEN="$CLOUDFLARE_PAGES_TOKEN" CLOUDFLARE_ACCOUNT_ID=663be9de4df296e54a37ccf447cc3dcc \
  npx wrangler pages deploy dist --project-name=glowdayseoul --branch=main --commit-dirty=true
```

Run wrangler from the project root so `./functions` is picked up for the Pages Functions.

## Verify before deploying

```bash
python3 tools/check_content.py   # CI preflight: 40 venues, 8 cards, 5 DMs, English-only (no browser)
python3 tools/verify.py          # 94 checks: above-the-fold step 1, quiz, pills, 40 venues, Naver links, driver card, layout, errors
python3 tools/verify_live.py     # the same walk against a deployed URL
python3 tools/edge_cases.py      # 4 neighbourhoods x 4 budget bands, unlock, restore
python3 tools/shots.py           # og-image.png + report screenshots into ../downloads
python3 tools/shots_live.py      # the compact screenshots of the deployed site into ../downloads
```

Both need Playwright's Chromium; on a bare container set
`LD_LIBRARY_PATH` to a sysroot holding `libnspr4`/`libnss3` (see `projects/tangjangmon/tmp/sysroot`).

## Layout rules (keep them)

1. **The quiz is the first screen.** On a phone, the hero and all four neighbourhood options end
   above the fold (`tools/verify.py` checks this). No intro paragraph sits between them.
2. **The plan summary is a pill row**, not prose: time range · level · stops · Korean level ·
   station. The timeline starts within one screen of it.
3. **The order is a six-step rail** (`#how-it-works` → `.flow`), one to three words per stop.
   On a phone it scrolls sideways.
4. **A pick is three lines**: name + `EN OK`, station, one hook. Nothing else is needed to
   choose a salon.

## Notes

- Venue prices and Instagram handles were collected on 2026-12-14 from public listings and
  change; prices are kept in `data.js` for ranking only, and the UI sends every price
  question to the DM. The `ig` handles and `bookingUrl` links were re-verified on
  2026-12-23 against each salon's own site or booking page.
- `FUSS Seongsu` has no confirmed handle and `Moatte` publishes no price — both are shown
  as unconfirmed rather than guessed.
