# Glow Day Seoul — preview v3 (`preview` branch)

Karrot-clean mobile structure with Glow Day Seoul's own warm editorial identity.
This branch is the **preview site only** — it deploys to
`https://preview.glowdayseoul.pages.dev` (`--branch=preview`). The live site
(`main` branch → `https://glowdayseoul.pages.dev`) is untouched.

## Design language

- **Surface** — pure white `#FFFFFF` full-bleed, `1px solid #F2F3F6` hairline dividers,
  ink `#212124`, secondary `#868B94`, muted `#ADB5BD`.
- **Glow palette** (not a Karrot clone) — coral-rose `#E86F52` (deep `#D95F43`), warm tint
  `#FDF3F0` (`#BF5440` ink), sage `#F4F7F5`, soft green `#EAF4EE` / `#2F7D5B` for `EN OK`.
  Category thumbnails use soft pastel gradients (peach / powder blue / blush / lilac / mint / leaf).
- **Type** — `Inter` UI + `Instrument Serif` for the `GLOW DAY SEOUL` banner title + `Noto Sans KR`.
- Active chip `#212124` with white text; inactive chip `#F2F3F6` with `#212124` text.
  Every chip, pill, tab and button is `white-space: nowrap`.

## Screens

- **Sticky top bar (52px)** — left `Seongsu ▾` opens the neighbourhood bottom sheet
  (Seongsu / Hongdae / Myeongdong / Gangnam / All Seoul); right search icon (toggles the search
  bar under the bar) and the `Guides` pill → `https://glowdayseoul.pages.dev/guides/`.
- **Home** — sticky horizontal category chips (`All · Personal Color · Head Spa · Gel Nails ·
  Makeup · Photo`) + subtle sort (`Most Popular / Recommended / A–Z`) and filters
  (`Online Booking`, `English OK`); compact 176px `hero-hanbok` welcome banner with the serif
  `GLOW DAY SEOUL` and "Welcome! Planning a trip to Korea?"; Karrot-style feed rows with a
  84×84 pastel category thumbnail, name, `Seongsu · 성수역 · note`, `EN OK` / `Online Book` /
  `IG DM` tags, and an `In 1-Day Plan` indicator or `+ Plan` mini action. No buttons clutter the rows.
- **PDP bottom sheet** — tap any row: category + duration, name, Korean name, neighbourhood ·
  station, booking method, "Price: Quoted in DM", note, ready-to-send Korean DM box, full-width
  `Copy Korean DM` (`#E86F52`), `Book` / `Instagram` / `Map`, and `Add to 1-Day Plan` (flips to
  `In 1-Day Plan — Change this slot`, which opens the salon picker).
- **1-Day tab** — 6 time-ordered stops 10:00 Personal Color → 11:30 Head Spa → 12:45 Gel Nails →
  14:00 Olive Young → 14:55 Makeup → 16:10 Profile Photo. Each stop is a Karrot row with a time
  badge and a `Change` button (5 salon stops) that opens the 8-option picker across Seoul;
  Olive Young is a shop stop with its own detail sheet. Picks persist in localStorage.
- **Taxi tab** — stop switcher chips + big-text Korean card (lead, salon Korean name, nearest
  station, English line) for the driver.
- **Haetae tab** — circular `haetae-avatar.webp` in the tab bar; a Karrot-chat-style screen with
  Haetae's header, bubble log, pick cards, quick prompts and free-text input. Rule-based replies
  from the live `/api/shops` catalog: tailored salon picks + ready-to-copy Korean booking DM.
  100% free — no external LLM API, no key.
- **Bottom 4-tab bar** — Home · 1-Day · Taxi · Haetae, fixed, 60px + safe-area.

## Files

```
index.html            markup / static copy
style.css             design tokens + all components (white · #F2F3F6 · #212124 · #E86F52)
app.js                catalog fetch, feed, PDP, 1-Day, Taxi, Haetae chat, tracking
data.js               the 40 curated salons + categories + Korean DM templates (fallback data)
assets/               hero-hanbok.png, hero-hanbok-{800,1344}.{webp,jpg},
                      haetae-avatar.{webp,png}, og-image.png
functions/api/shops.js   GET /api/shops — KV-backed catalog with built-in 40-shop fallback
functions/api/track.js   POST /api/track — existing whitelist (events used: page_view, shop_view,
                         shop_click, dm_copy, hood_select, view_switch, search_used, haetae_open,
                         haetae_prompt, timeline_pick, timeline_picker_open, driver_card_opened)
functions/api/stats.js   GET /api/stats — daily counters (existing)
tools/build_catalog.py   regenerates functions/api/shops.js from data.js
tools/verify.py          Playwright verification (390×844 + 360×740), local or live
tools/local_server.py    local static server with /api/shops, /api/track for testing
```

## `/api/shops`

Reads Workers KV (`GDS_KV`, key `shops_catalog_v1`) when populated; otherwise returns the
built-in 40 curated salons. See the function header for the record shape. Flags are truthful
and derived from verified links: `online_booking` 32, `dm_only` 8, `en_ok` 19, `popular` 12;
`rating` / `review_count` stay `null` until real data is written to KV.

## Deploy (preview branch only)

```bash
cd /workspace/tmp/wr
CLOUDFLARE_API_TOKEN="$CLOUDFLARE_PAGES_TOKEN" npx wrangler pages deploy <dist> \
  --project-name=glowdayseoul --branch=preview --commit-dirty=true
```

`<dist>` = this branch minus `tools/`, `README.md`, `.gitignore`.

## Verify

```bash
python3 tools/verify.py https://preview.glowdayseoul.pages.dev/ --shots <dir>
python3 tools/verify.py http://127.0.0.1:8798/ --local   # serves this tree via tools/local_server.py
```

## Tracking

`/api/track` is unchanged and keeps its whitelist. QA browsers (`navigator.webdriver`) send
`qa: true` and are dropped server-side, so preview QA never lands in `/api/stats`.
