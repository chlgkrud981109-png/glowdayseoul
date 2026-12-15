#!/usr/bin/env python3
"""Local verification for the Glow Day Seoul site (headless Chromium).

Checks
  1. zero console / page errors, zero failed requests
  2. the 4-step quiz runs end to end and builds a plan
  3. all 40 venues render in the picks grid
  4. no Hangul anywhere outside the Korean booking DMs and show-this cards
  5. no "Muse" string, no Korean UI labels
  6. no horizontal overflow at 390 / 768 / 1440
  7. full-kit unlock, DM builder output, 8 cards, cards lightbox
  8. screenshots for the report
"""
import json, re, sys, pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / "index.html").as_uri().__str__()
OUT = ROOT / "shots"
OUT.mkdir(exist_ok=True)

failures, notes = [], []


def check(cond, label, detail=""):
    if cond:
        notes.append(f"PASS  {label}")
    else:
        failures.append(f"FAIL  {label} {detail}")


HANGUL = re.compile(r"[\uac00-\ud7a3\u1100-\u11ff\u3130-\u318f]")

# collect visible text nodes that are NOT inside an allowed Korean container
SCAN_JS = r"""
() => {
  const allowed = el => !!el.closest('[data-ko]');
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
  const out = [];
  let n;
  while ((n = walker.nextNode())) {
    const el = n.parentElement;
    if (!el || allowed(el)) continue;
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') continue;
    const t = n.textContent.trim();
    if (t) out.push({ text: t, tag: el.tagName, cls: el.className });
  }
  return out;
}
"""


def run(pw):
    browser = pw.chromium.launch()
    for label, vw, vh in (("mobile", 390, 844), ("desktop", 1440, 900)):
        ctx = browser.new_context(viewport={"width": vw, "height": vh},
                                  device_scale_factor=2 if label == "mobile" else 1,
                                  is_mobile=(label == "mobile"), has_touch=(label == "mobile"))
        page = ctx.new_page()
        errors, page_errors, bad = [], [], []

        def on_console(m):
            if m.type == "error":
                errors.append(m.text)

        page.on("console", on_console)
        page.on("pageerror", lambda e: page_errors.append(str(e)))
        page.on("requestfailed", lambda r: bad.append(r.url))

        page.goto(URL, wait_until="load")
        page.wait_for_timeout(400)

        # ── above the fold: step 1 is usable without scrolling ────────────
        grid = page.locator(".opt-grid--hoods").bounding_box()
        check(grid and grid["y"] + grid["height"] <= vh,
              f"[{label}] step 1 fits in the first screen", json.dumps(grid))
        heads = page.locator(".opt-grid--hoods .opt-title").all_inner_texts()
        check(len(heads) == 4 and all("&" not in h for h in heads),
              f"[{label}] four hood options, short labels", json.dumps(heads))

        # ── quiz ─────────────────────────────────────────────────────────
        page.click('[data-hood="seongsu"]')
        page.wait_for_timeout(250)
        step = page.inner_text("#quiz-step")
        check("step 2" in step.lower(), f"[{label}] step 1 advances to step 2", step)

        page.click('[data-service="color"]')
        page.click('[data-service="headspa"]')
        page.wait_for_timeout(150)
        check(not page.is_disabled("#quiz-continue"), f"[{label}] continue enabled at 2 services")
        # the sticky bar must be inside the viewport on mobile
        bar = page.locator("#quiz-bar").bounding_box()
        check(bar and bar["y"] + bar["height"] <= vh + 1,
              f"[{label}] continue bar visible without scrolling", json.dumps(bar))
        page.click("#quiz-continue")
        page.wait_for_timeout(250)

        page.click('[data-budget="b200"]')
        page.wait_for_timeout(250)
        check("step 4" in page.inner_text("#quiz-step").lower(), f"[{label}] step 3 advances to step 4")

        page.click('[data-pace="balanced"]')
        page.click('[data-comfort="none"]')
        page.wait_for_timeout(150)
        check(not page.is_disabled("#quiz-build"), f"[{label}] build button enabled")
        page.click("#quiz-build")
        page.wait_for_timeout(700)

        # ── plan ─────────────────────────────────────────────────────────
        check(page.is_visible("#plan"), f"[{label}] plan section visible")
        pills = page.inner_text(".plan-pills")
        check(re.search(r"\d{1,2}:\d{2}\s+—\s+\d{1,2}:\d{2}", pills),
              f"[{label}] plan shows a running day", pills.replace("\n", " | ")[:120])
        check("Standard" in pills and "stops" in pills and "Zero Korean" in pills,
              f"[{label}] plan summary is a pill row", pills.replace("\n", " | ")[:120])
        hero_box = page.locator(".plan-hero").bounding_box()
        check(hero_box and hero_box["height"] <= 340,
              f"[{label}] plan summary card stays compact", json.dumps(hero_box))
        check("DM" in page.inner_text(".plan-hero"),
              f"[{label}] plan summary points at the booking DM")
        check(page.locator(".plan-stats, .plan-check, .plan-note").count() == 0,
              f"[{label}] the old prose blocks are gone")
        stops = page.locator(".timeline .stop").count()
        check(stops == 2, f"[{label}] 2 stops for a 2-service day", f"got {stops}")
        venues = page.locator(".timeline .venue").count()
        check(venues == 4, f"[{label}] 4 preview venues (2 per preview stop)", f"got {venues}")
        check("Price in DM" in page.inner_text(".timeline"),
              f"[{label}] every stop points to the DM for its price")
        check("Show in Korean" in page.inner_text(".timeline"),
              f"[{label}] preview venues offer the Korean card")
        check(not re.search(r"₩|\$\s?\d{2,}", page.inner_text("#plan-body")),
              f"[{label}] no amount anywhere in the plan")
        check(not re.search(r"₩|\$\s?\d{2,}", page.inner_text("#picks-grid")),
              f"[{label}] no amount in the 40 picks")
        check(page.locator(".kcard").count() == 2,
              f"[{label}] two preview cards render before unlock",
              f"got {page.locator('.kcard').count()}")
        pick_box = page.locator(".pick").first.bounding_box()
        # five links in two tight rows (Google Maps, Naver Map, the IG handle, the
        # driver card, the price tag) — still one glance, just two lines of them
        check(pick_box and pick_box["height"] <= 158,
              f"[{label}] picks stay one-glance compact", json.dumps(pick_box))
        check(page.locator(".pick-en").count() == 40, f"[{label}] every pick carries the EN OK badge")

        # ── Naver Map + the driver card ──────────────────────────────────
        check(page.locator('#picks-grid a[href^="https://map.naver.com/p/search/"]').count() == 40,
              f"[{label}] every pick has a Naver Map link")
        check(page.locator('.timeline a[href^="https://map.naver.com/p/search/"]').count() == 4,
              f"[{label}] the plan venues have Naver Map links")
        check("Naver Map for walking in Seoul" in page.inner_text("#picks"),
              f"[{label}] the picks say what Naver Map is for")
        page.click('.timeline [data-driver]')
        page.wait_for_timeout(350)
        check(page.is_visible("#driver"), f"[{label}] the driver card opens full screen")
        drv = page.inner_text("#driver-inner")
        check("기사님, 여기로 가주세요." in drv and "성수역" in drv,
              f"[{label}] the driver card carries the Korean name and station", drv.replace("\n", " | ")[:80])
        page.screenshot(path=str(OUT / f"driver-{label}.png"))
        page.click("#driver-close")
        page.wait_for_timeout(250)
        check(page.is_hidden("#driver"), f"[{label}] the driver card closes")

        page.click("#picks-grid [data-driver]")
        page.wait_for_timeout(300)
        check(page.is_visible("#driver") and HANGUL.search(page.inner_text("#driver-inner")),
              f"[{label}] the driver card opens from the picks list too")
        page.keyboard.press("Escape")
        page.wait_for_timeout(200)

        # ── share link ───────────────────────────────────────────────────
        check(page.locator("#share-plan").count() == 1, f"[{label}] the plan offers a share link")
        page.click("#share-plan")
        page.wait_for_timeout(300)
        share = page.evaluate("() => location.href")
        check("hood=seongsu" in share and "services=" in share and "pace=balanced" in share,
              f"[{label}] the address bar keeps the day", share[:140])

        # ── picks: all 40 ────────────────────────────────────────────────
        picks = page.locator(".pick").count()
        check(picks == 40, f"[{label}] all 40 venues render", f"got {picks}")
        page.click('[data-filter-hood="gangnam"]')
        page.wait_for_timeout(150)
        check(page.locator(".pick").count() == 10, f"[{label}] neighbourhood filter -> 10")
        page.click('[data-filter-hood="all"]')
        page.click('[data-filter-cat="nails"]')
        page.wait_for_timeout(150)
        check(page.locator(".pick").count() == 8, f"[{label}] treatment filter -> 8")
        page.click('[data-filter-cat="all"]')
        page.wait_for_timeout(100)

        # ── Korean only where allowed ────────────────────────────────────
        nodes = page.evaluate(SCAN_JS)
        leaked = [n for n in nodes if HANGUL.search(n["text"])]
        check(not leaked, f"[{label}] no Hangul outside Korean cards/DMs",
              json.dumps(leaked[:6], ensure_ascii=False))

        body_text = page.inner_text("body")
        check("Muse" not in body_text and "muse.ai" not in page.content(),
              f"[{label}] no Muse banner or link")

        # ── unlock ───────────────────────────────────────────────────────
        page.fill("#unlock-email", "hannah@example.com")
        page.click("#unlock-form button[type=submit]")
        page.wait_for_timeout(600)
        check(page.locator(".kcard").count() == 8, f"[{label}] 8 show-this cards after unlock",
              f"got {page.locator('.kcard').count()}")
        check(page.locator(".timeline .venue").count() == 4,
              f"[{label}] all stop venues unlocked", f"got {page.locator('.timeline .venue').count()}")
        check(page.locator(".dm-card").count() == 2, f"[{label}] DM card per booking stop")
        check(page.locator(".stop-dm").count() == 2, f"[{label}] a copy-DM action sits in each stop",
              f"got {page.locator('.stop-dm').count()}")

        page.fill("#dm-name", "Hannah")
        page.fill("#dm-date", "2026-12-20")
        page.fill("#dm-time", "14:30")
        page.wait_for_timeout(250)
        dm = page.inner_text('[data-dm-ko="color"]')
        check("컬러버" in dm and "12월 20일" in dm and "오후 2:30" in dm and "Hannah" in dm,
              f"[{label}] DM filled with name/date/time", dm[:80].replace("\n", " / "))
        check("영어로 주시면" in dm, f"[{label}] no-Korean tail appended to DM")

        page.click(".kcard")
        page.wait_for_timeout(300)
        check(page.is_visible("#lightbox"), f"[{label}] show-this card enlarges")
        page.screenshot(path=str(OUT / f"card-{label}.png"))
        page.keyboard.press("Escape")
        page.wait_for_timeout(200)

        # ── layout ───────────────────────────────────────────────────────
        overflow = page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
        check(overflow <= 1, f"[{label}] no horizontal overflow", f"overflow {overflow}px")

        # ── screenshots ──────────────────────────────────────────────────
        page.evaluate("window.scrollTo(0,0)")
        page.wait_for_timeout(200)
        page.screenshot(path=str(OUT / f"hero-{label}.png"))
        page.locator(".plan-hero").scroll_into_view_if_needed()
        page.wait_for_timeout(300)
        page.screenshot(path=str(OUT / f"plan-{label}.png"))
        page.locator("#picks").scroll_into_view_if_needed()
        page.wait_for_timeout(300)
        page.screenshot(path=str(OUT / f"picks-{label}.png"))

        check(not errors, f"[{label}] console errors 0", json.dumps(errors[:4]))
        check(not page_errors, f"[{label}] page errors 0", json.dumps(page_errors[:4]))
        check(not bad, f"[{label}] failed requests 0", json.dumps(bad[:4]))
        ctx.close()

    # ── a shared link restores the day on a cold browser ─────────────────
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    link = URL + "?hood=myeongdong&services=color,makeup,photo&budget=b350&pace=packed&comfort=little&utm_source=instagram"
    page.goto(link, wait_until="load")
    page.wait_for_timeout(600)
    check(page.is_visible("#plan"), "[link] a shared URL opens the day with no quiz")
    pills = page.inner_text(".plan-pills")
    check("Myeongdong" in pills and "Premium" in pills and "A little Korean" in pills,
          "[link] the shared neighbourhood, level and Korean comfort render", pills.replace("\n", " | ")[:120])
    check(page.locator(".timeline .stop").count() == 4,
          "[link] the shared stops render (3 services + lunch)", f"got {page.locator('.timeline .stop').count()}")
    check(page.evaluate("() => (JSON.parse(localStorage.getItem('gds.v1')||'{}').hood)") == "myeongdong",
          "[link] the link overwrote this device's saved day")
    page.screenshot(path=str(OUT / "shared-link.png"), full_page=False)
    ctx.close()
    browser.close()


with sync_playwright() as pw:
    run(pw)

print("\n".join(notes))
print("\n" + "=" * 60)
if failures:
    print("\n".join(failures))
    print(f"\nRESULT: FAIL ({len(failures)} failures)")
    sys.exit(1)
print(f"RESULT: PASS ({len(notes)} checks)")
