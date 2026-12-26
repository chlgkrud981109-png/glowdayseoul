# Glow Day Seoul — preview v4 (`preview` branch)

Airbnb 2025 Services/Experiences tone — pure white canvas, wide air, rounded photo
cards, soft 3D icons, one coral action per screen — on top of the v4 3-tap flow.

This branch is the **preview site only** — it deploys to
`https://preview.glowdayseoul.pages.dev` (`--branch=preview`). The live site
(`main` branch → `https://glowdayseoul.pages.dev`) is untouched.

## Flow (see `products/glowdayseoul/PRD-v4-Flowchart.md`)

- **S1 Home** — brand-only header · Hanbok 4 + Haetae hero card · `Your Seoul glow day, in 3 taps.`
  · Q1 `Where are you staying?` · 4 photo neighbourhood cards (`Seongsu · Hongdae · Myeongdong · Gangnam`,
  each with a real-photo card and salon count) · one coral CTA `Plan my day with Haetae →`
  (fixed dock; the bottom tab bar is hidden during onboarding).
- **S2 Duration** — `How long do you have?` · `2–3 hours` / `Half day` (default, Most popular) / `Full day`
  with 3D icons · one tap builds the day.
- **S3 My Day** — `Your Seongsu day · 10:00 – 14:30 · 3 stops` · stop cards
  (time · 3D category icon · category · salon · station · ★ rating (reviews) · `EN OK`)
  · coral `Copy all 3 Korean DMs` · `Show Taxi Driver (Korean)` sheet · `See all 24 in Seongsu ↓`
  · `More options` · guides links · bottom 3 tabs `Home · My Day · Haetae`.
- **Branch A · PDP bottom sheet** — category · name · Korean name · hood · station · rating · `EN OK`
  · `Price: Quoted in DM` · note · Korean DM preview · coral `Copy Korean DM` · small grey
  `Book · Instagram · Map` · underlined `Change this slot →` (or `Put this in My Day` from Explore).
- **Branch A2 · Change-slot picker** — same category in this neighbourhood + other neighbourhoods,
  `Shuffle`, picking keeps the 3 stops.
- **Branch B · Explore** — `GET /api/shops` 107 salons (Seongsu 24 · Hongdae 29 · Myeongdong 23 · Gangnam 31)
  · pill search · `Seongsu / All Seoul` toggle · `More options` sheet (Treatment · Online booking ·
  English OK · Sort) · editorial rows (3D category icon, name, station, ★ rating (reviews), `EN OK`;
  a row uses `shop.photo` when the KV record has one).
- **Branch C · Haetae tab** — greeting bubble · 3 quick chips (`Seongsu · 4 hours`, `Hongdae · half day`,
  `Skincare only`) · free text · rule-based reply = timeline card + Korean DM + `Add to My Day`.
- **Taxi sheet** — big Korean salon name + nearest station, stop switcher.

## Rules kept

- No price numbers anywhere (PDP: `Price: Quoted in DM` only).
- Ratings only when KV has both `rating` and `review_count` (59 of 107 today).
- No fake shop photos: shops without a `photo` use an editorial row; category icons are the 3D set.
- No external LLM / API key — Haetae is rule-based.
- `qa: true` (navigator.webdriver) never lands in `/api/stats`.

## Files

```
index.html              S1–S3 + Explore + Haetae + sheets
style.css               tokens + components (white · #F2F3F6 · #212124 · #E86F52 · #FDF3F0)
app.js                  catalog fetch, day builder, PDP/picker/taxi/options sheets, Haetae, tracking
data.js                 40 curated fallback salons + category + Korean DM templates
assets/                 hero-hanbok-4-{800,1344}.{webp,jpg} · v4-hood-{seongsu,hongdae,myeongdong,gangnam}.webp
                        · v4-ico-{color,headspa,nails,makeup,photo,quick,half,full}.webp
                        · haetae-avatar.{webp,png} · og-image.png
functions/api/shops.js  GET /api/shops — KV catalog (shops_catalog_v1) with built-in 40 fallback
functions/api/track.js  POST /api/track — v4 events: home_view, first_cta_click (ttf_ms), plan_built
                        (duration), dm_copied (kind), explore_open, more_options_open + existing ones
functions/api/stats.js  GET /api/stats — daily counters + `v4` funnel ratios and median ttf_ms
tools/                  build_catalog.py · verify.py · local_server.py
```

## Tracking (`v4` funnel in `/api/stats`)

`home_view` → `first_cta_click {hood, kind:'hood'|'cta', ttf_ms}` → `plan_built {hood, duration, stops, services}`
→ `dm_copied {hood, kind:'day'|'pdp'|'haetae'}`. `/api/stats` returns `v4.conv_first_cta`,
`conv_plan`, `conv_dm`, `dm_ready_day`, `median_ttf_ms` alongside the existing fields.

## Deploy (preview branch only)

```bash
export PATH=/workspace/.local/node/node-v22.20.0-linux-x64/bin:$PATH
cd /workspace/tmp/wr
CLOUDFLARE_API_TOKEN="$CLOUDFLARE_PAGES_TOKEN" \
  ./node_modules/.bin/wrangler pages deploy <dist> \
  --project-name=glowdayseoul --branch=preview --commit-dirty=true
```

`<dist>` = this tree minus `tools/`, `README.md`, `.gitignore`, `local-api*`.
