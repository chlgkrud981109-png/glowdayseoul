# Glow Day Seoul — preview v6 (`preview` branch)

4 tabs (**Home · Search · My Plan · Settings**) + a modular route builder on
Home. White canvas, `#222222` charcoal, `#E86F52` coral point, 1px `#EBEBEB`
lines, 16px radius cards. No AI-tone 3D icons, no questionnaire, no fixed
route templates.

This branch is the **preview site only** — it deploys to
`https://preview.glowdayseoul.pages.dev` (`--branch=preview`). The live site
(`main` branch → `https://glowdayseoul.pages.dev`) is untouched.

## Flow

- **Home — modular route builder** (first screen, no questions asked)
  1. **Neighbourhood** — 4 photo tiles (`Seongsu · Hongdae · Myeongdong · Gangnam`).
     Switching re-matches every slot to that neighbourhood's salons instantly.
  2. **Treatments** — switch rows for the five catalogue treatments
     (`Personal color · Head spa · Nails · Makeup · Profile photo`) with a
     duration + salon count. **Personal color, Head spa and Nails start switched on**
     so a first-time visitor sees a finished 3-stop route right away.
     `Skin Care · Lash & Brow · K-Pop Hair` sit below as dashed *Soon* chips
     (no salons for them in the 107-shop KV catalogue yet — tapping only
     shows a toast, never an empty step).
  3. **Your route** — the switched-on modules stack as time-ordered step cards
     on a coral timeline: `10:00 → 11:30 → 13:30` (75 / 60 / 60 min, 15-min walk
     gaps, a 60-min lunch break before the third stop; 4th stop `14:45`,
     5th `16:00`). Each card shows the picked shop (icon/photo, name,
     station, ★ rating with review count) and a **`Change shop`** pill that opens
     the same-neighbourhood picker (with `Shuffle`) to swap the salon in one tap.
  4. **Sticky CTA** above the tab bar — `Save to My Plan · Copy DMs`
     (becomes `Update My Plan · Copy DMs` once saved). Saves the assembled
     modules as **My Plan** and opens the Plan tab with a toast
     (`Saved to My Plan — 3 stops` / `My Plan updated — 3 stops`).
- **Search** — all **107 salons from KV `/api/shops`**: search field (name,
  Korean name, station, note, category, hood — all four languages), hood chips
  (`All Seoul · Seongsu · Hongdae · Myeongdong · Gangnam`), category chips
  (`All · Personal color · Head spa · Nails · Makeup · Photo`), count + Filter
  sheet (Sort: Recommended / Most popular / A–Z · Booking: Online booking /
  English OK). Every row has `+ Add`; tapping the row opens the **PDP bottom
  sheet** — intro note, `Price: Quoted in DM`, booking method
  (Online booking / Instagram DM), location, Korean DM preview,
  **`+ Add to My Plan`**, Copy Korean DM, and Book · Instagram · Map links.
  Adding from another neighbourhood moves the plan there (toast says so).
- **My Plan** — the saved route (empty state until the first save, with a
  `Build a route on Home` button): time-ordered steps with
  **`Change shop` · `Copy DM` · `Remove`** on each card; big
  **`Copy all N Korean DMs`** (numbered `1. Name · 10:00` + Korean DM) and
  **`Taxi card for your driver (Korean)`** (per-stop Korean name + nearest
  station).
- **Settings** — **Language** list (`English · 한국어 · 中文 · 日本語`, radio rows,
  synced two-way with the header pill), **Seoul Beauty Guide** link
  (`https://glowdayseoul.pages.dev/guides/`), **Replay the intro splash**
  (plays the splash overlay again immediately), **Service info** and
  **Data & sources** info sheets (107 salons, hood counts, rated count, no
  invented ratings/photos, cookie/localStorage use).

## Rules kept

- No price numbers anywhere (PDP: `Price: Quoted in DM` only).
- Ratings only when KV has `rating` (59 of 107 today), never invented.
- No fake shop photos: shops without a `photo` use a category line icon.
- No external LLM / API key.
- `qa: true` (navigator.webdriver) never lands in `/api/stats` counters.

## Languages (EN · 한국어 · 中文 · 日本語) + splash

- Header right: `Guides` + compact `🌐 EN ▾` pill (`#lang-btn`, `#lang-menu`)
  and the Settings language list share one state: `localStorage` `gds.lang`,
  URL `?lang=ko|zh|ja` (removed for EN), `<html lang>`, and tab labels:
  EN `Home · Search · My Plan · Settings` / KO `홈 · 검색 · 일정 · 설정` /
  ZH `首页 · 搜索 · 行程 · 设置` / JA `ホーム · 検索 · プラン · 設定`.
- `i18n.js` holds the language pack: every English UI string as key → `[ko, zh, ja]`,
  the 107 shop `note` one-liners, and the `station` rewriter. Booking DMs, the
  taxi card body and shop `ko` names stay Korean — they go to the salon/driver.
- Splash: on the first visit in 24h (no `gds_seen_splash=1` cookie) a full-bleed
  portrait splash shows `assets/hero-hanbok-4-splash.webp` (720×1280, 9:16,
  `?v=20261226d` — the cloud‑lettering `Glow Day Seoul` art with the four
  characters) edge to edge on mobile with `object-fit: cover`. There is **no HTML
  title overlay and no top gradient** — only `alt="Glow Day Seoul"` for
  accessibility and one tiny bottom line (12.5px, `rgba(255,255,255,.9)`,
  four languages) over a whisper of bottom shade. On wide screens the portrait
  sits centered in a 9:16 frame over a blurred backdrop. Auto-fades after 1.2s
  (0.3s transition), sets the cookie (`max-age=86400; path=/`), tap anywhere
  skips, `?splash=1` forces it, Settings replays it.
- Assets: hood images `?v=20261226b`.

## Files

```
index.html              Home + Search + My Plan + Settings + sheets (PDP, picker, taxi, filter, info)
style.css               tokens (#FFFFFF · #222222 · #E86F52 · #6A6A6A · #EBEBEB · #F7F7F7)
app.js                  catalog fetch, route builder, search, plan, PDP, picker, taxi, settings, language, splash
i18n.js                 language pack EN/KO/ZH/JA (UI strings, 107 shop notes, station rewriter)
data.js                 40 curated fallback salons + category + Korean DM templates
assets/                 v4-hood-{seongsu,hongdae,myeongdong,gangnam}.webp · hero-hanbok-4-splash.webp · og-image.png
functions/api/shops.js  GET /api/shops — KV catalog (shops_catalog_v1) with built-in 40 fallback
functions/api/track.js  POST /api/track — events incl. v6 module_toggle, plan_saved, plan_add, plan_remove, info_open
functions/api/stats.js  GET /api/stats — daily counters + breakdowns
tools/                  build_catalog.py · local_server.py · verify_v6.py · (older verify*.py kept for history)
```

## State (localStorage `gds.v6`)

`{ hood, mods: ['color','headspa','nails', …], picks: { 'seongsu:color': shopId, … },
planSaved: true|false }` — picks are stored per neighbourhood + treatment, so
switching hood back and forth keeps each hood's choices. A v5 visitor's hood and
picks are carried over on first load.

## Tracking

`home_view` · `hood_select {hood}` · `module_toggle {hood, cat, kind:'on'|'off'}` ·
`timeline_picker_open` / `timeline_pick {kind:'picker'}` · `plan_saved {hood, stops, services, kind:'save'|'update'}` ·
`plan_add {kind:'search'|'pdp'}` · `plan_remove` · `dm_copied {kind:'plan_all'|'plan_one'|'pdp'}` ·
`search_used {kind:'search'|'hood:…'|'cat:…'}` · `shop_view` / `shop_click` · `driver_card_opened` ·
`view_switch {kind}` · `lang_switch {lang}` · `info_open {kind}`.

## Verify

```bash
cd /workspace/tmp/gds-v4-wt
GDS_ROOT=/workspace/tmp/gds-v4-wt python3 tools/local_server.py 8801 &
LD_LIBRARY_PATH=/workspace/.libs/root/usr/lib/x86_64-linux-gnu:/workspace/tmp/sysroot/usr/lib/x86_64-linux-gnu \
  python3 tools/verify_v6.py http://127.0.0.1:8801/ /workspace/tmp/gds-v6-shots
```

`verify_v6.py` (390×844, iPhone UA) walks the cloud splash (no overlay title,
1.2s auto close, cookie, revisit, tap skip), the 4-tab shell, the modular builder
(hood match, toggles, picker swap, save), My Plan (copy all / single DM / remove /
update / taxi), Search (107 KV salons, chips, filter sheet, PDP, `+ Add`),
Settings (language ×4 both ways from pill and list, guides link, info sheets,
replay splash), persistence and overflow/console checks, and writes the report
screenshots (`v6-splash-390.png`, `v6-home-390.png`, `v6-home-ko-390.png`,
`v6-search-390.png`, `v6-plan-390.png`, `v6-settings-390.png`).

`verify.py` / `verify_v4.py` / `verify_v5*.py` target older flows and are kept for history.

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
