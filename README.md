# Glow Day Seoul — Karrot-style preview (`preview` branch)

Mobile-first redesign of Glow Day Seoul in a warm, calm Karrot (당근마켓)-inspired UI.
This branch is the **preview site only** — it deploys to
`https://preview.glowdayseoul.pages.dev` (`--branch=preview`). The live site
(`main` branch → `https://glowdayseoul.pages.dev`) is untouched.

## What is on the page

- **Hero** — `assets/hero-hanbok.png` (the four wool-felt Hanbok characters, with the blue
  Haetae) starts flush at the very top of the screen, full-bleed, with the editorial
  **GLOW DAY SEOUL** title in the cream scrim — no separate top navbar. A small floating
  `Guides` pill sits top-right over the image (links to the live Traveler Guides at
  `https://glowdayseoul.pages.dev/guides/`), and a slim sticky bar (brand + Guides) appears
  only after the hero has scrolled out of view.
- **Welcome + neighbourhood** — "Welcome! Planning a trip to Korea?" and 1-tap neighbourhood
  cards: Seongsu, Hongdae, Myeongdong, Gangnam.
- **View switcher** — `1-Day Timeline` (Personal colour → Head spa → Gel nails → Olive Young →
  Makeup → Profile photo, 10:00–16:55; every stop has a `Change salon` pill that opens a sheet
  listing all 8 same-category salons — 2 in the neighbourhood + 6 in the other neighbourhoods —
  and the pick is saved in localStorage) or
  `Explore & Search` (Karrot feed list, search + filter chips + sort).
- **Salon card** — category badge/icon, name, neighbourhood · nearest station, `EN OK` pill
  (only where true), `Copy DM` / `Book` / `Instagram` / `Map` pills (one line, never wrapped).
  Explore cards add an `Add to Timeline` / `In Timeline` pill: add any salon straight into
  its category slot on the 1-Day Timeline (tap `In Timeline` to jump to that stop).
- **Sticky bottom bar** — `Show Taxi Driver (Korean)` opens a sheet with the destination's
  Korean name in very large type and the nearest station.
- **Ask Haetae** — floating bottom-right button with the blue Haetae's cropped avatar. Opens a
  Karrot-chat-style sheet with 3 quick prompts, free-text input, and rule-based answers from the
  live `/api/shops` catalog: tailored salon picks plus a ready-to-copy Korean booking DM.
  100% free — no external LLM API, no key.

## Files

```
index.html            markup / static copy
style.css             Karrot-style design tokens (bg #F7F6F2 · card #FFFFFF · line #EEEEF0 ·
                      ink #212124 · accent #E86F52, Instrument Serif + Inter + Noto Sans KR)
app.js                catalog fetch, timeline, explore, taxi sheet, Haetae chat, tracking
data.js               the 40 curated salons + categories + Korean DM templates (fallback data)
assets/               hero-hanbok.png (original), hero-hanbok-{800,1344}.{webp,jpg},
                      haetae-avatar.{webp,png} (circular crop from the hero), og-image.png
functions/api/shops.js   GET /api/shops — KV-backed catalog with built-in 40-shop fallback
functions/api/track.js   POST /api/track — event collector (existing funnel + Karrot events)
functions/api/stats.js   GET /api/stats — daily counters (existing)
tools/build_catalog.py   regenerates functions/api/shops.js from data.js
```

## `/api/shops`

Reads Workers KV (`GDS_KV`, key `shops_catalog_v1`) when populated; otherwise returns the
built-in 40 curated salons. A KV shop with a known `id` overrides that record field by field;
unknown ids are appended; invalid KV data is ignored and the built-in list is returned.

```json
{
  "ok": true, "catalog": "shops_catalog_v1", "version": 1,
  "source": "builtin | kv", "kv_error": null, "updated_at": "…", "count": 40,
  "meta": { "review_data": false, "review_shops": 0, "note": "…" },
  "neighborhoods": [ { "id": "seongsu", "name": "Seongsu", "ko": "성수", … } ],
  "categories": [ { "id": "color", "short": "Personal colour", "duration": 75, "icon": "palette", … } ],
  "shops": [ {
    "id": "colorlover", "name": "ColorLover", "ko": "컬러버", "hood": "seongsu", "cat": "color",
    "station": "Seongsu Exit 3", "note": "…", "ig": "colorlover_consulting", "bookingUrl": null,
    "online_booking": false, "dm_only": true, "en_ok": false, "popular": true, "pop_rank": 1,
    "rating": null, "review_count": null, "order": 0
  } ]
}
```

Flags (truthful, derived from the verified links in `data.js`):

| flag | meaning | count |
| --- | --- | --- |
| `online_booking` | salon has its own online booking page (`bookingUrl`) | 32 |
| `dm_only` | no booking page → Instagram DM is the way in | 8 |
| `en_ok` | the booking path is an English-language page (URL evidence) | 19 |
| `popular` | curated editor shortlist — **not** review counts | 12 |
| `rating` / `review_count` | `null` until real review data is written to KV | — |

KV record shape to populate later (zero-redeploy updates):

```json
{ "version": 1, "updated_at": "2026-12-26T00:00:00Z",
  "shops": [ { "id": "colorlover", "rating": 4.6, "review_count": 120 } ] }
```

`PUT` that JSON to key `shops_catalog_v1` in KV namespace `GDS_KV`, and `/api/shops` (and the
page on next load) serves it — including `review_count` / `rating` sorting for `Popular`.

## Deploy

```bash
cd /workspace/tmp/wr
CLOUDFLARE_API_TOKEN=$CLOUDFLARE_PAGES_TOKEN npx wrangler pages deploy <dist> \
  --project-name=glowdayseoul --branch=preview --commit-dirty=true
```

`<dist>` = this branch minus `tools/`, `README.md` (see `tools/verify.py` for the checks).

## Tracking

`/api/track` keeps the existing funnel events and adds `shop_click`, `dm_copy`, `hood_select`,
`view_switch`, `search_used`, `haetae_open`, `haetae_prompt`, `timeline_pick`,
`timeline_picker_open`. `navigator.webdriver` browsers
(the QA checks) send `qa: true` and are dropped server-side, so preview QA never lands in
`/api/stats`.
