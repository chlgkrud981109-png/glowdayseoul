# Glow Day Seoul — preview v5 (`preview` branch)

Discover-first, Airbnb Experiences tone: white canvas, `#222222` ink, 1px `#EBEBEB`
lines, soft 16px photo cards, one dark action per screen. No 3D icons, no
uppercase tracking labels, no character hero, no questionnaire wizard.

This branch is the **preview site only** — it deploys to
`https://preview.glowdayseoul.pages.dev` (`--branch=preview`). The live site
(`main` branch → `https://glowdayseoul.pages.dev`) is untouched.

## Flow

- **Discover (first screen, no questions asked)** — the finished day is there the
  moment the page opens.
  - **Sticky plan pill** (Airbnb-style: white 999px pill, 1px `#EBEBEB` border,
    `0 3px 12px rgba(0,0,0,.08)` shadow, magnifier + two lines):
    `Seongsu · Half day` / `3 stops · Edit plan`. Tapping opens the **Plan sheet**
    (neighbourhood photo tiles + `2–3 hours / Half day / Full day`) which changes
    the feed and My Day **instantly**; the dark button opens My Day.
  - **Self-serve tools right under the pill** — a rounded search field
    (`Search salons, treatments, or areas...`, live over the 107 KV salons) and
    category chips `All · Personal colour · Head spa · Nails · Makeup · Photo`.
    Typing or picking a chip switches the feed to a results list (Seongsu / All Seoul)
    with a `+ Add` button on every row → adds that salon to My Day (switches the day
    to Full day if that treatment isn't in the current plan yet).
  - **Hero course card** — hood photo (`assets/v4-hood-*.webp`, 16px radius, heart
    top-right), `Seongsu 1-Day Glow`, shop names, `4.5h · 3 stops · Free Korean DM kit`,
    a 3-stop timeline preview (`10:00 ColorLover → 11:30 Day’er Seongsu → 13:30 5x5 Nail Studio`)
    and the dark `#222222` button `Open plan & Copy Korean DMs` → My Day.
  - **Popular beauty courses** — horizontal snap cards: `Seongsu Colour & Head Spa`
    (4.5h), `Hongdae K-Beauty Makeover` (4.5h), `Myeongdong Express Glow` (2h 55m),
    `Gangnam Skin & Glass Nail` (6h). Each is built from the best-rated salon per
    treatment in that neighbourhood; the card shows shop names, average ★ + review
    count, hours and stops. Tapping sets those picks and opens My Day on that course.
  - **Top-rated in {hood}** — 5 salons with real Creatrip ratings (`★ 5.0 (1,380)`),
    then `Browse all 107 salons →` → Explore (All Seoul).
- **Bottom tab bar is always visible**: `Discover · My Day · Haetae`.
- **My Day** — hood photo banner with the plan title, `stops · 10:00 – 14:30`,
  a rounded timeline card (time + minutes | salon · category · station | ★ (reviews) · EN),
  dark `Copy all N Korean DMs`, text links `Taxi card (Korean)` / `Browse all N in {hood}`.
- **Branches** — PDP bottom sheet (Korean DM, `Price: Quoted in DM`, Book · Instagram · Map,
  `Change this slot` / `Put this in My Day`), change-slot picker (`Shuffle`), Taxi driver
  sheet, Explore (search, Seongsu / All Seoul tabs, Filter sheet: Treatment · Online
  booking · English OK · Sort), Haetae chat (rule-based, `Add to My Day`).

## Rules kept

- No price numbers anywhere (PDP: `Price: Quoted in DM` only).
- Ratings only when KV has `rating` (59 of 107 today); a course's ★ is the average of
  its stops' catalogue ratings (review count = sum), never invented.
- No fake shop photos: shops without a `photo` use a category line icon.
- No external LLM / API key — Haetae is rule-based.
- `qa: true` (navigator.webdriver) never lands in `/api/stats`.

## Files

```
index.html              Discover + My Day + Explore + Haetae + sheets (plan, PDP, picker, taxi, filter)
style.css               tokens + components (#FFFFFF · #222222 · #6A6A6A · #EBEBEB · #F7F7F7)
app.js                  catalog fetch, courses, day builder, discover search, sheets, Haetae, tracking
data.js                 40 curated fallback salons + category + Korean DM templates
assets/                 v4-hood-{seongsu,hongdae,myeongdong,gangnam}.webp · haetae-avatar.{webp,png} · og-image.png
functions/api/shops.js  GET /api/shops — KV catalog (shops_catalog_v1) with built-in 40 fallback
functions/api/track.js  POST /api/track — events incl. v5 plan_sheet_open, plan_change, plan_built.course
functions/api/stats.js  GET /api/stats — daily counters + `v4` funnel ratios and median ttf_ms
tools/                  build_catalog.py · verify.py · verify_v4.py · verify_v5.py · local_server.py
```

## Tracking

Discover: `home_view` → `first_cta_click {hood, kind:'hero'|'course'|'sheet', ttf_ms}` →
`plan_built {hood, duration, stops, services, course?}` → `dm_copied {kind:'day'|'pdp'|'haetae'}`.
Plan pill: `plan_sheet_open {hood, duration}`, `plan_change {kind:'hood'|'duration', hood, duration}`.
Self-serve: `search_used {kind:'discover'|'chip:<cat>'|...}`, `timeline_pick {kind:'discover'|'picker'|'explore'|'haetae'}`.

## Verify

```bash
cd /workspace/tmp/gds-v4-wt
GDS_ROOT=/workspace/tmp/gds-v4-wt python3 tools/local_server.py 8801 &
LD_LIBRARY_PATH=/workspace/.libs/root/usr/lib/x86_64-linux-gnu:/workspace/tmp/sysroot/usr/lib/x86_64-linux-gnu \
  python3 tools/verify_v5.py http://127.0.0.1:8801/ /workspace/tmp/gds-v5-shots
```

(`verify.py` / `verify_v4.py` target the older v3/v4 flows and are kept for history.)

## Deploy (preview branch only)

```bash
export PATH=/workspace/.local/node/node-v22.20.0-linux-x64/bin:$PATH
cd /workspace/tmp/wr
CLOUDFLARE_API_TOKEN="$CLOUDFLARE_PAGES_TOKEN" \
  ./node_modules/.bin/wrangler pages deploy <dist> \
  --project-name=glowdayseoul --branch=preview --commit-dirty=true
```

`<dist>` must be the deploy root that contains `functions/` (run wrangler with that cwd so
Functions are bundled): this tree minus `tools/`, `README.md`, `.gitignore`, `local-api*`.
