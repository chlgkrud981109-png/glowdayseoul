# Glow Day Seoul — preview v4 (`preview` branch)

Clean product tone (Airbnb / Fresha / Toss): white canvas, `#222222` ink,
1px `#EBEBEB` dividers, generous air, one dark action per screen. No 3D icons,
no coral pills, no uppercase tracking labels, no character hero.

This branch is the **preview site only** — it deploys to
`https://preview.glowdayseoul.pages.dev` (`--branch=preview`). The live site
(`main` branch → `https://glowdayseoul.pages.dev`) is untouched.

## Flow (see `products/glowdayseoul/PRD-v4-Flowchart.md`)

- **S1 Home** — header `Glow Day Seoul` (left) · `Guides` (right, → live `/guides/`) ·
  `Where are you staying?` · 2×2 neighbourhood photo cards (`Seongsu · Hongdae · Myeongdong · Gangnam`)
  with only the name and `24 salons` under each photo. Tapping a card goes straight to S2.
- **S2 Duration** — `Back` · hood name · `How long do you have?` ·
  `2–3 hours` / `Half day` (Popular) / `Full day` rows with `3 stops · 4 h 30 min` — text only,
  1px dividers, no icons. Tapping a row builds the day.
- **S3 My Day** — `Seongsu · 3 stops` · `10:00 – 14:30` · timeline rows
  `time | salon · category · station | ★ 5.0 · EN` on 1px dividers ·
  `#222222` `Copy all 3 Korean DMs` · text links `Taxi card (Korean)` / `Browse all 24 in Seongsu` ·
  bottom 3 tabs `Home · My Day · Haetae` (1.5px line icons, flat bar).
- **Branch A · PDP bottom sheet** — category · name · Korean name · hood · station · ★ (reviews) · `EN`
  · `Price: Quoted in DM` hairline row · note · Korean DM in a `#F7F7F7` block · dark `Copy Korean DM`
  · underlined `Book · Instagram · Map` · `Change this slot →`.
- **Branch A2 · Change-slot picker** — same category in this neighbourhood + other neighbourhoods,
  `Shuffle`, picking keeps the day.
- **Branch B · Explore** — `GET /api/shops` 107 salons (Seongsu 24 · Hongdae 29 · Myeongdong 23 · Gangnam 31)
  · pill search · `Seongsu / All Seoul` underline tabs · `Filter` pill (Filter sheet: Treatment ·
  Online booking · English OK · Sort) · list rows with a 1.5px category line icon in a 40px circle,
  name, `category · station`, `★ 5.0 (1,380) · EN` (plain text, no chips). A row uses `shop.photo` when KV has one.
- **Branch C · Haetae tab** — small avatar + `Haetae`, short greeting · 3 quick chips
  (`Seongsu · 4 hours`, `Hongdae · half day`, `Skincare only`) · free text · rule-based reply =
  timeline + Korean DM + `Add to My Day`.
- **Taxi sheet** — big Korean salon name + nearest station, stop switcher.

## Rules kept

- No price numbers anywhere (PDP: `Price: Quoted in DM` only).
- Ratings only when KV has `rating` (59 of 107 today); Explore shows the review count too.
- No fake shop photos: shops without a `photo` use a category line icon.
- No external LLM / API key — Haetae is rule-based.
- `qa: true` (navigator.webdriver) never lands in `/api/stats`.

## Files

```
index.html              S1–S3 + Explore + Haetae + sheets
style.css               tokens + components (#FFFFFF · #222222 · #6F6F6F · #EBEBEB · #F7F7F7)
app.js                  catalog fetch, day builder, PDP/picker/taxi/filter sheets, Haetae, tracking
data.js                 40 curated fallback salons + category + Korean DM templates
assets/                 v4-hood-{seongsu,hongdae,myeongdong,gangnam}.webp · haetae-avatar.{webp,png} · og-image.png
functions/api/shops.js  GET /api/shops — KV catalog (shops_catalog_v1) with built-in 40 fallback
functions/api/track.js  POST /api/track — v4 events: home_view, first_cta_click (ttf_ms), plan_built
                        (duration), dm_copied (kind), explore_open, more_options_open + existing ones
functions/api/stats.js  GET /api/stats — daily counters + `v4` funnel ratios and median ttf_ms
tools/                  build_catalog.py · verify.py · verify_v4.py · local_server.py
```

## Tracking (`v4` funnel in `/api/stats`)

`home_view` → `first_cta_click {hood, kind:'hood', ttf_ms}` → `plan_built {hood, duration, stops, services}`
→ `dm_copied {hood, kind:'day'|'pdp'|'haetae'}`. `/api/stats` returns `v4.conv_first_cta`,
`conv_plan`, `conv_dm`, `dm_ready_day`, `median_ttf_ms` alongside the existing fields.

## Verify

```bash
GDS_ROOT=/workspace/tmp/gds-v4-wt python3 tools/local_server.py 8801 &
LD_LIBRARY_PATH=/workspace/.libs/root/usr/lib/x86_64-linux-gnu:/workspace/tmp/sysroot/usr/lib/x86_64-linux-gnu \
  python3 tools/verify_v4.py http://127.0.0.1:8801/ /workspace/tmp/gds-v4-clean-shots
```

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
