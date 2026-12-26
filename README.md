# Glow Day Seoul — preview v6.2 (`preview` branch)

4 tabs (**Home · Search · My Plan · Settings**) + a modular route builder on
Home, styled after the cloud splash art: sky-tinted canvas `#F4F8FD` → white,
white cards with a soft sky shadow (`0 4px 16px rgba(43,125,233,.08)`), sky
blue `#2B7DE9` for selection / active / main CTA, terracotta coral `#E86F52`
for stars, timeline dots and points, and the haetae avatar (`assets/haetae-avatar.webp`)
as a small welcome card on Home + page avatar on My Plan / Settings.

This branch is the **preview site only** — it deploys to
`https://preview.glowdayseoul.pages.dev` (`--branch=preview`). The live site
(`main` branch → `https://glowdayseoul.pages.dev`) is untouched.

## Flow

- **Home — modular route builder** (first screen, no questions asked)
  0. **Hero card** — haetae avatar + `Seoul K-beauty planner` / `Build your glow day`
     (the splash's characters continue into the app).
  1. **Neighbourhood — one horizontally scrolling row of region pills**
     (single line, `flex-wrap: nowrap; overflow-x: auto`, scrollbar hidden, the next
     pill peeks at the right edge so swiping left→right is obvious):
     `All Seoul 107` · `Seongsu 24` · `Hongdae 29` · `Myeongdong 23` · `Gangnam 31` ·
     `Apgujeong · Cheongdam 12` · `Sinsa · Garosu-gil 7` ·
     `Yeonnam Soon` · `Hannam · Itaewon Soon` · `Jamsil Soon` · `Euljiro · Jongno 2`.
     - The four KV neighbourhoods + `All Seoul` are direct filters.
     - **Focused areas** are matched from each KV shop's station text:
       `Apgujeong|Cheongdam|Gangnam-gu Office` → Apgujeong · Cheongdam (12 salons,
       all five treatments); `Sinsa|Dosan` → Sinsa · Garosu-gil (7 salons).
     - **Expanding areas** (`Yeonnam` → Hongdae, `Hannam · Itaewon` / `Jamsil` → Gangnam,
       `Euljiro · Jongno` → Myeongdong) show an info banner and borrow the nearest
       neighbourhood's most-reviewed salons for any treatment they don't have yet
       (Euljiro · Jongno has its own 2: MyColorLab colour, Lala Nail nails). A focused
       area missing one treatment (Sinsa · Garosu-gil nails) copies the parent too and
       says so inside the salon sheet. No region ever leaves an empty route.
     - The selected pill is solid sky blue (`#2B7DE9`) with white text; the old four
       photo tiles (`v4-hood-*.webp`) are gone from the repo.
  2. **Treatments** — cards for the five catalogue treatments
     (`Personal color · Head spa · Nails · Makeup · Profile photo`), Personal color,
     Head spa and Nails on by default. Each card's sub line shows
     `75 min · 4 salons · Damppeum Personal Color Seongsu` (duration · salon count in
     the selected region · currently picked salon).
     - **Tap the card body** → the **salon sheet** for that region + treatment:
       live search (name, Korean name, station, note, treatment, area — all four
       languages), sort chips **Most reviewed (default) · Top rated · Name A–Z**
       (driven by the real KV `review_count` / `rating`; unrated salons sort last),
       and rows with icon, name, `★ 5.0 · 1,380 reviews · station`, one-line note,
       and a **Selected** badge + check on the current pick. Tapping a row picks it
       immediately: switches the module on if it was off, pins the salon, closes the
       sheet and shows a toast (`{cat} on — {name} added at {time}` / `Route updated — …`).
     - **Tap the round mark on the right** → quick on/off toggle (no sheet).
     - `Skin Care · Lash & Brow · K-Pop Hair` sit below as dashed *Soon* chips
       (no salons for them in the 107-shop KV catalogue yet).
     - Default pick per region + treatment = the most-reviewed salon (ties → rating,
       then catalogue order): e.g. Seongsu head spa → YOU Hair Salon Seongsu
       `★ 5.0 (1,380)`.
  3. **Your route** — the switched-on modules stack as time-ordered step cards on a
     coral-dot timeline: `10:00 → 11:30 → 13:30` (75 / 60 / 60 min, 15-min walk
     gaps, a 60-min lunch break before the third stop; 4th stop `14:45`, 5th `16:00`).
     Each card shows the picked shop (icon/photo, name, station, ★ rating with review
     count) and a **`Change shop`** pill that opens the same-region picker (with
     `Shuffle`) to swap the salon in one tap.
  4. **Sticky CTA** above the tab bar — `Save to My Plan · Copy DMs`
     (becomes `Update My Plan · Copy DMs`, coral, once saved). Saves the assembled
     modules as **My Plan** and opens the Plan tab with a toast.
- **Search** — all **107 salons from KV `/api/shops`**: search field, region chips
  (`All Seoul` + the four neighbourhoods + Apgujeong · Cheongdam + Sinsa · Garosu-gil),
  category chips, count + Filter sheet (Sort: Recommended / Most popular / A–Z ·
  Booking: Online booking / English OK), white list card, every row `+ Add`, PDP
  bottom sheet (intro, `Price: Quoted in DM`, booking method, location, Korean DM,
  `+ Add to My Plan`, Copy Korean DM, Book · Instagram · Map).
- **My Plan** — avatar + kicker (`Seongsu · 3 stops` or the region name), saved route
  (empty state until first save), per-step **`Change shop` · `Copy DM` · `Remove`**,
  **`Copy all N Korean DMs`**, **`Taxi card for your driver (Korean)`**.
- **Settings** — avatar + title, **Language** (`English · 한국어 · 中文 · 日本語`,
  synced two-way with the header pill), **Seoul Beauty Guide**, **Replay the intro
  splash**, **Service info** and **Data & sources** sheets (regions list + counts,
  107 salons, 59 / 107 rated).

## Rules kept

- No price numbers anywhere (PDP: `Price: Quoted in DM` only).
- Ratings only when KV has `rating` (59 of 107 today), never invented.
- No fake shop photos: shops without a `photo` use a category line icon.
- No external LLM / API key.
- `qa: true` (navigator.webdriver) never lands in `/api/stats` counters.

## Languages (EN · 한국어 · 中文 · 日本語) + splash

- Header right: `Guides` + compact `🌐 EN ▾` pill (`#lang-btn`, `#lang-menu`)
  and the Settings language list share one state: `localStorage` `gds.lang`,
  URL `?lang=ko|zh|ja` (removed for EN), `<html lang>`, and tab labels.
- **IP-country default language** (`functions/_middleware.js` + the inline bootstrap in
  `index.html` `<head>`): on `GET /` the middleware reads the visitor's country from
  `request.cf.country` (fallback `CF-IPCountry`) and stamps `data-geo-lang` /
  `data-geo-country` on `<html>` — **KR → ko · JP → ja · CN/TW/HK/MO → zh · anything
  else → en**. Priority, resolved before first paint:
  1. `?lang=ko|en|zh|ja` in the URL (always wins)
  2. `localStorage gds.lang` — the visitor's own pick in the switcher / Settings
  3. `data-geo-lang` — the IP-country default (never written to `localStorage`, so a
     first-time visitor simply follows their country)
  4. `en`
  While a non-English default is being applied `<html>` carries `gds-i18n-pending` and
  the body stays hidden, so English never flashes before the translation lands (2.5 s
  fail-safe). `?geo=JP` is a verification override for the country lookup only.
  `/api/*`, `/guides/*` and assets are not touched by the middleware.
- `i18n.js` holds the language pack: every English UI string as key → `[ko, zh, ja]`,
  the 107 shop `note` one-liners, region names (`REGION4`: 압구정·청담, 신사·가로수길,
  연남, 한남·이태원, 잠실, 을지로·종로), and the `station` rewriter. Booking DMs, the
  taxi card body and shop `ko` names stay Korean.
- Splash: first visit in 24h (cookie `gds_seen_splash=1`) shows
  `assets/hero-hanbok-4-splash.webp` (720×1280, `?v=20261226d`) full-bleed; auto-fades
  after 1.2s, tap skips, `?splash=1` forces, Settings replays.

## Files

```
index.html              Home + Search + My Plan + Settings + sheets (cat shop, PDP, picker, taxi, filter, info)
style.css               sky-tone tokens (#F4F8FD · #FFFFFF · #2B7DE9 · #E86F52), sky cards, region rail, salon sheet
app.js                  catalog fetch, regions, route builder, salon sheet, search, plan, PDP, picker, taxi, settings, language, splash
i18n.js                 language pack EN/KO/ZH/JA (UI strings, REGION4, 107 shop notes, station rewriter)
data.js                 40 curated fallback salons + category + Korean DM templates
assets/                 hero-hanbok-4-splash.webp · haetae-avatar.webp/.png · og-image.png (hood tiles removed in v6.2)
functions/api/shops.js  GET /api/shops — KV catalog (shops_catalog_v1, 107) with built-in 40 fallback
functions/api/track.js  POST /api/track — events incl. v6 module_toggle, plan_saved, plan_add, plan_remove, info_open; hood enum incl. region ids
functions/api/stats.js  GET /api/stats — daily counters + breakdowns
functions/_middleware.js  GET / and /index.html → stamps data-geo-lang / data-geo-country (IP-country default language)
tools/                  build_catalog.py · local_server.py · verify_v6_2.py · verify_geo.py · verify_geo_middleware.mjs · (older verify*.py kept for history)
```

## State (localStorage `gds.v6`)

`{ hood, mods: ['color','headspa','nails', …], picks: { 'seongsu:color': shopId, 'apgujeong:color': shopId, 'all:headspa': shopId, … }, planSaved: true|false }`
— `hood` is the region id (`seongsu · hongdae · myeongdong · gangnam · apgujeong ·
sinsa · yeonnam · hannam · jamsil · euljiro · all`), `?hood=<id>` restores it, and
picks are stored per region + treatment. Existing v6 / v5 visitors keep their picks.

## Tracking

`home_view` · `hood_select {hood}` · `module_toggle {hood, cat, kind:'on'|'off'}` ·
`timeline_picker_open {hood, cat, kind:'cat_sheet'}` · `timeline_pick {kind:'picker'|'cat_sheet'}` ·
`plan_saved {hood, stops, services, kind:'save'|'update'}` · `plan_add {kind:'search'|'pdp'}` ·
`plan_remove` · `dm_copied {kind:'plan_all'|'plan_one'|'pdp'}` · `search_used {kind:'search'|'hood:…'|'cat:…'|'catsort:…'}` ·
`shop_view` / `shop_click` · `driver_card_opened` · `view_switch {kind}` · `lang_switch {lang}` · `info_open {kind}`.

## Verify

```bash
cd /workspace/tmp/gds-v4-wt
GDS_ROOT=/workspace/tmp/gds-v4-wt python3 tools/local_server.py 8802 &
LD_LIBRARY_PATH=/workspace/.libs/root/usr/lib/x86_64-linux-gnu:/workspace/tmp/sysroot/usr/lib/x86_64-linux-gnu \
  python3 tools/verify_v6_2.py http://127.0.0.1:8802/ /workspace/tmp/gds-v6-shots
```

`verify_v6_2.py` (390×844, iPhone UA) checks: splash · hero avatar · single-row region
rail (no wrap, horizontal scroll, all 11 pills, focused areas Apgujeong·Cheongdam 12 /
Sinsa·Garosu-gil 7, expanding areas with banner + nearby fill, Euljiro·Jongno 2, All
Seoul) · module card sub line with picked salon · **card body → salon sheet** with
default **Most reviewed** order (YOU Hair Salon Seongsu `★ 5.0 / 1,380` first) · live
search · Top rated / Name A–Z sort · picking a salon updates the route (and turns an
off module on) · mark toggle · Change shop picker · save → My Plan (DMs, taxi) ·
Search 107 + region chips + PDP + Add · Settings × 4 languages (region names, sheet
labels) · persistence · overflow / console errors. Writes the report screenshots
`v6-2-home-ko-390.png`, `v6-2-cat-sheet-ko-390.png`, `v6-2-search-ko-390.png`,
`v6-2-plan-ko-390.png`, `v6-2-settings-ko-390.png` (+ EN/ZH/JA extras) to the out dir.

Geo default-language checks (need the Functions — `wrangler pages dev` locally, or a
live deployment):

```bash
node tools/verify_geo_middleware.mjs                      # middleware unit checks (no network)
cd /workspace/tmp/gds-v4-wt
node node_modules/wrangler/bin/wrangler.js pages dev . --port 8803 --ip 127.0.0.1 &
python3 tools/verify_geo.py http://127.0.0.1:8803/        # ?geo=KR/JP/TW/US mapping, priority, no flash
python3 tools/verify_geo.py https://glowdayseoul.pages.dev/
```

## Deploy (preview branch only)

```bash
export PATH=/workspace/.local/node/node-v22.20.0-linux-x64/bin:$PATH
cd /workspace/tmp/wr
CLOUDFLARE_API_TOKEN="$CLOUDFLARE_PAGES_TOKEN" \
  ./node_modules/.bin/wrangler pages deploy . --cwd=<dist> \
  --project-name=glowdayseoul --branch=preview --commit-dirty=true
```

`<dist>` is the deploy root that contains `functions/` (this tree minus `tools/`,
`README.md`, `.gitignore`, `local-api*`). Pass `. --cwd=<dist>` so wrangler bundles
`functions/` from the deploy root; otherwise a static-only deploy goes out and
`/api/*` returns HTML. Look for `Uploading Functions bundle` in the output.
