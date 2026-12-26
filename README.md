# Glow Day Seoul — `preview` branch

This branch builds the preview site (`https://preview.glowdayseoul.pages.dev`, deploy with `--branch=preview`). It mirrors `main` and adds preview-only guards: `index.html` carries `<meta name="robots" content="noindex, nofollow">` and `_headers` sends `X-Robots-Tag: noindex, nofollow`; the Cloudflare Web Analytics beacon is left out so preview visits never count toward the production site.

# Glow Day Seoul

A Seoul K-beauty day planner for visitors — build a glow day across Seongsu, Hongdae,
Myeongdong and Gangnam (or the focused areas inside them), swap salons, and copy Korean
booking DMs. **This is a planner, not a booking agency.** Nothing is booked or charged
here; the visitor sends the DM or opens the salon's own booking page and pays the salon
directly.

The live site is the **v6.3 4-tab planner** (Home · Search · My Plan · Settings) that
grew out of the `preview` branch (v6.2 + IP-country default language), merged into
`main` with the Traveler Guides SEO pages kept intact.

## Live

- https://glowdayseoul.pages.dev — Cloudflare Pages project `glowdayseoul` (production, `main`).
- https://glowdayseoul.pages.dev/guides/ — Traveler Guides (SEO hub):
  `/guides/seoul-kbeauty-day-itinerary` and `/guides/how-to-book-seoul-salons`.
- https://preview.glowdayseoul.pages.dev — preview environment (`preview` branch), `noindex`.

## What the planner does

- **Home (v7)** — the splash artwork carried into the page: sky and the four felt friends
  (`assets/cast/`, cut out of the splash). Each treatment has a guide who walks in when it is switched on; neighbourhood tabs, treatment chips (Personal color, Head spa and Nails on by
  default) and the finished day (`10:00 → 11:30 → 13:30 …`) in one 390×844 screen. **Change** on a
  stop opens the salon sheet (**Most reviewed · Top rated · Name A–Z**; search appears above 8 salons).
  Sticky **Save and go to booking**.
- **Search — all 107 salons from `GET /api/shops`** (KV `shops_catalog_v1`, built-in 40
  fallback in `data.js`): search, region chips, category chips, Filter sheet (Sort
  Recommended / Most popular / A–Z · Online booking · English OK), PDP bottom sheet
  (`Price: Quoted in DM`, booking method, location, Korean DM, `+ Add to My Plan`,
  Copy Korean DM, Book · Instagram · Map).
- **My Plan** — the saved route as a timeline. Each stop has the one booking button that works for
  that salon: its booking page (`Book on Creatrip` …), or **Copy DM & open Instagram** when Instagram
  is the only way in. **Your visit** (name, date, people; kept in `localStorage`) fills every Korean
  message. Coming back from a booking page asks whether it went through; each booked stop moves haetae
  one stretch further along the line. **Korean cards**: taxi, arriving, running late, sensitive skin, paying.
- **Settings** — language (English · 한국어 · 中文 · 日本語), Seoul Beauty Guide link,
  Service info, Data & sources. (No splash-replay row; `?splash=1` stays as a dev flag.)
- State lives in `localStorage` `gds.v6`; `?hood=<id>` deep-links a region; splash is shown
  once per 24h (`gds_seen_splash=1`) and forced with `?splash=1`.
- No price numbers anywhere (`Price: Quoted in DM`), ratings only when the KV catalog has
  one (59 / 107), no invented shop photos.

## Languages + IP-country default

Four UI languages: **EN · 한국어 · 中文 · 日本語** (`i18n.js`; English is the key, with
`[ko, zh, ja]` values; shop one-liners and station names are translated too — booking DMs
and the taxi card stay Korean).

`functions/_middleware.js` stamps `data-geo-lang` / `data-geo-country` on `<html>` for
`GET /` (only the planner shell — `/api/*`, `/guides/*` and assets pass through) from the
visitor's country (`request.cf.country`, fallback `CF-IPCountry`):

| Country | Default language |
| --- | --- |
| KR | `ko` |
| JP | `ja` |
| CN · TW · HK · MO | `zh` |
| anything else / unknown | `en` |

Priority, resolved before first paint by the inline bootstrap in `index.html` `<head>`:

1. `?lang=ko|en|zh|ja` in the URL (explicit link) — always wins
2. `localStorage` `gds.lang` — the visitor's own pick in the header pill or Settings
3. `data-geo-lang` — the IP-country default (never written to `localStorage`, so a
   first-time visitor simply follows the country they connect from)
4. `en`

While a non-English default is being applied, `<html>` carries `gds-i18n-pending` and the
body stays hidden (`visibility: hidden`) until `app.js` has applied the translations, so
English never flashes first (2.5 s fail-safe). `?geo=JP` is a verification override for the
country lookup only (it changes that one response's suggested default and stores nothing).
The middleware sets `Cache-Control: private` and `Vary: CF-IPCountry` on the rewritten HTML
and drops `ETag`, because the response is country-labelled.

## Traveler Guides (SEO)

Two static English guide pages plus a hub, on the same sky-tone design system as `/`:
`guides/guide-base.css` (canvas `#F4F8FD`, white cards, sky `#2B7DE9`, Inter) layered with
`guides/guide.css` (guide components). The header mirrors the planner bar — `Glow Day Seoul`
wordmark left, `Guides · Day itinerary · How to book` + a sky `Plan your day` pill right.

| URL | Target queries |
| --- | --- |
| `/guides/` | hub, linked from the planner header (`Guides`) and Settings |
| `/guides/seoul-kbeauty-day-itinerary` | Seoul K-beauty day itinerary · order of personal colour, head spa, nails · Seongsu vs Hongdae vs Myeongdong vs Gangnam beauty |
| `/guides/how-to-book-seoul-salons` | how to book a Korean beauty salon without Korean · Seoul hair salon Instagram DM template · personal colour booking Korea foreigners |

- Clean URLs are canonical (`/guides/<slug>`, no `.html`); Cloudflare Pages redirects
  `/guides/<slug>.html` to the clean URL.
- Each guide carries `<title>`, meta description, canonical, Open Graph/Twitter tags and
  JSON-LD: `Article` + `BreadcrumbList` + `FAQPage` (the visible FAQ matches the schema).
- No salon price is printed — every guide says "Price in DM". Guides are English-only.
- CTAs to the planner carry `utm_source=seo&utm_medium=organic&utm_campaign=guide_itinerary`
  (or `guide_booking`, `guides_hub`); `app.js` keeps `utm_*` in `sessionStorage` and attaches
  it to every funnel event.
- `guides/guide-track.js` posts one `page_view` (with `path`, referrer host, `utm_*`, and
  `qa: true` when `navigator.webdriver`) to `/api/track`, so guide traffic shows in
  `/api/stats` breakdowns (`page_view.path`, `page_view.utm_campaign`, `page_view.utm_source`).
- `sitemap.xml` lists `/`, `/guides/` and the two guides; `robots.txt` allows crawling,
  disallows `/api/` and points to the sitemap.

## Files

```
index.html                 4-tab planner shell + sheets; <head> holds the geo/language bootstrap and the Web Analytics beacon
style.css                  sky-tone design system (#F4F8FD · #FFFFFF · #2B7DE9 · #E86F52)
app.js                     catalog fetch, regions, route builder, salon sheet, search, plan, PDP, taxi, settings, language, splash, tracking
i18n.js                    language pack EN/KO/ZH/JA (UI strings, REGION4, 107 shop notes, station rewriter)
data.js                    40 curated fallback salons + categories + Korean DM templates
assets/                    hero-hanbok-4-splash.webp · haetae-avatar.webp/.png · og-image.png
og-image.png               root share card used by the guides (1200×630)
guides/                    index.html, seoul-kbeauty-day-itinerary.html, how-to-book-seoul-salons.html,
                           guide.css, guide-base.css (sky base), guide-track.js
functions/_middleware.js   GET / → data-geo-lang / data-geo-country (IP-country default language)
functions/api/shops.js     GET  /api/shops — KV catalog (shops_catalog_v1, 107) with built-in 40 fallback
functions/api/track.js     POST /api/track — funnel event collector (KV, append-only)
functions/api/stats.js     GET  /api/stats — daily counters, breakdowns, v4 ratios
sitemap.xml · robots.txt   crawl files (main)
_headers                   security headers + cache policy
deploy/github-workflow.yml template for push-to-deploy GitHub Actions (not active)
tools/                     verification scripts (not deployed) — see Verify
```

## Tracking

`home_view` · `hood_select {hood}` · `module_toggle {hood, cat, kind:'on'|'off'}` ·
`timeline_picker_open {hood, cat, kind:'cat_sheet'}` · `timeline_pick {kind:'picker'|'cat_sheet'}` ·
`plan_saved {hood, stops, services, kind:'save'|'update'}` · `plan_add` · `plan_remove` ·
`dm_copied {kind:'plan_all'|'plan_one'|'pdp'}` · `search_used` · `shop_view` / `shop_click` ·
`driver_card_opened` · `view_switch {kind}` · `lang_switch {lang}` · `info_open {kind}` ·
`stop_booked {kind, hood, cat, name}` · `trip_details {kind}` · `korean_card {kind}` ·
guide pages send `page_view {ref, utm_*, path}`.

Two analytics layers, both cookie-less and invisible in the visitor UI:

1. **Page views** — Cloudflare Web Analytics beacon in `index.html` `<head>`
   (`data-cf-beacon` token `95b557c5a6494ba5a7d899fe20c82659`, site
   `4beeccf5e42c442eb550a10cafe0398d`). Do not also turn on the Pages project's own Web
   Analytics setting, or visits are counted twice.
2. **Funnel events** — `app.js` posts JSON to `POST /api/track` (`functions/api/track.js`),
   one KV entry per event in `GDS_KV` (`glowdayseoul-funnel`,
   id `59ffce8e45bd4fd094f96ad31542ef5c`, bound on production and preview).
   `GET /api/stats?days=7` (or `?day=YYYY-MM-DD`) aggregates them: `funnel`, `totals`,
   `by_day`, `breakdowns`, `v4` ratios. No IP, cookie, email or user agent is stored;
   automated browsers (`navigator.webdriver`) are flagged `qa` and not counted.
   `/api/*` is `noindex` (header + `robots.txt`).

## Deploying

Cloudflare Pages project `glowdayseoul`, Direct Upload with wrangler (bundles
`functions/` from the deploy root — the log must say `Uploading Functions bundle`, otherwise
`/api/*` and the geo language middleware are not deployed):

```bash
export PATH=/workspace/.local/node/node-v22.20.0-linux-x64/bin:$PATH
rm -rf dist && mkdir -p dist
cp -r index.html style.css app.js data.js i18n.js assets functions guides \
      og-image.png robots.txt sitemap.xml _headers dist/
CLOUDFLARE_API_TOKEN="$CLOUDFLARE_PAGES_TOKEN" \
  node node_modules/wrangler/bin/wrangler.js pages deploy dist \
  --project-name=glowdayseoul --branch=main --commit-dirty=true
```

- `--branch=main` → production `https://glowdayseoul.pages.dev`.
- `--branch=preview` → `https://preview.glowdayseoul.pages.dev` (preview also sends
  `X-Robots-Tag: noindex` through its own `_headers` in the preview branch).
- The token is saved in the vault as `CLOUDFLARE_PAGES_TOKEN`. Account id
  `663be9de4df296e54a37ccf447cc3dcc`.
- `deploy/github-workflow.yml` is a template: copy it to `.github/workflows/deploy.yml`
  to switch on push-to-deploy (needs repository secret `CLOUDFLARE_API_TOKEN`).

## Verify

```bash
# geo default language — middleware unit checks (no network)
node tools/verify_geo_middleware.mjs

# geo default language — Playwright against Functions (local wrangler pages dev or live)
python3 tools/verify_geo.py https://glowdayseoul.pages.dev/     # ?geo= mapping, priority, no flash
python3 tools/verify_geo.py http://127.0.0.1:8803/              # after: wrangler pages dev . --port 8803

# full v6.2 UI suite (needs the 107-shop KV or local-api-shops.json via tools/local_server.py)
python3 tools/verify_v6_2.py https://glowdayseoul.pages.dev/ /workspace/tmp/gds-v6-shots

# guide pages + crawl files (no browser) — legacy v4 checks note below
python3 tools/check_content.py
```

- `tools/verify_geo.py` — 41 checks: country → language for KR/JP/CN/TW/HK/MO/US/GB/FR,
  real IP country, `?lang=` > saved `gds.lang` > geo > en, manual switch sticks across
  reloads and countries, body hidden until translated (no English flash), API/guides not
  rewritten, console errors 0.
- `tools/verify_v6_2.py` — 170 checks on 390×844: splash, region rail, salon sheet,
  module toggle, Change shop, save → My Plan, search 107 + PDP + Add, Settings × 4
  languages, persistence, overflow, console errors.
- `tools/verify_v7.py [url]` — current UI suite: 4 languages in parallel, booking target of every stop,
  sorting, filters, persistence, sheet drag, overflow (`PW_CHANNEL=chrome` uses installed Chrome).
  `verify_v6_2.py` checks the retired v6.2 layout and no longer passes.
- `tools/local_server.py` — static server with `/api/shops` from `local-api-shops.json`
  (107) and a stub `/api/track` for the UI suite without Functions.
- Legacy from the retired v4 page (kept for reference, no longer pass against v6):
  `tools/verify_v4_quiz.py` (old `tools/verify.py`), `check_content.py`, `verify_live.py`,
  `shots.py`, `shots_live.py`, `edge_cases.py`, `budget_probe.py`, `og.html`. Older preview
  suites (`verify.py` v3, `verify_v4.py`, `verify_v5.py`, `verify_v5_i18n.py`,
  `verify_v6.py`, `verify_v6_2.py`) are historical too; `verify_v7.py` is the current one.

## Rules kept

1. No price numbers anywhere — `Price: Quoted in DM` only; ratings only when the catalog has them.
2. Recommended picks, not paid placements.
3. No fake shop photos: shops without a photo use a category line icon.
4. No external LLM / API key.
5. Nothing reaches another person: no booking, message or email is sent from the app.
6. `qa: true` (`navigator.webdriver`) never lands in `/api/stats` counters.
7. `_headers` never puts `X-Robots-Tag: noindex` on production; only `/api/*` is noindex.
