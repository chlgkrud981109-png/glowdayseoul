#!/usr/bin/env python3
"""Walks the deployed site itself: quiz -> plan -> unlock -> 40 picks, and screenshots."""
import pathlib, re, sys, json
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "https://glowdayseoul-beta.pages.dev/"
ROOT = pathlib.Path(__file__).resolve().parent.parent
DL = ROOT.parents[1] / "downloads"
HANGUL = re.compile(r"[\uac00-\ud7a3]")
SEL = "[data-ko]"
problems = []

with sync_playwright() as pw:
    b = pw.chromium.launch()

    # ── mobile: the whole flow ───────────────────────────────────────────
    m = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                      is_mobile=True, has_touch=True)
    p = m.new_page()
    errs = []
    p.on("console", lambda x: errs.append(x.text) if x.type == "error" else None)
    p.on("pageerror", lambda e: errs.append(str(e)))
    p.goto(URL + "?utm_source=instagram&utm_medium=reel&utm_campaign=beta_launch", wait_until="load")
    p.wait_for_timeout(600)

    p.click('[data-hood="hongdae"]'); p.wait_for_timeout(250)
    for s in ("color", "headspa", "nails"):
        p.click(f'[data-service="{s}"]'); p.wait_for_timeout(90)
    bar = p.locator("#quiz-bar").bounding_box()
    if not bar or bar["y"] + bar["height"] > 845:
        problems.append(f"continue bar not pinned on mobile: {bar}")
    p.click("#quiz-continue"); p.wait_for_timeout(250)
    p.click('[data-budget="b200"]'); p.wait_for_timeout(250)
    p.click('[data-pace="packed"]'); p.click('[data-comfort="none"]'); p.wait_for_timeout(150)
    p.click("#quiz-build"); p.wait_for_timeout(900)

    h = p.inner_text(".plan-hero")
    if "One day in Hongdae" not in h:
        problems.append("plan title wrong: " + h[:80])
    stops = p.locator(".timeline .stop").count()
    if stops != 4:
        problems.append(f"3 services -> expected 4 stops (with lunch), got {stops}")
    pills = pw_pills = p.inner_text(".plan-pills")
    if "stops" not in pills or "Price" in pills:
        problems.append(f"plan pill row wrong: {pills[:60]}")
    hero_h = p.locator(".plan-hero").bounding_box()["height"]
    if hero_h > 340:
        problems.append(f"plan summary not compact: {hero_h:.0f}px")
    if p.locator(".kcard").count() != 2:
        problems.append(f"preview cards {p.locator('.kcard').count()} (expected 2)")

    p.locator(".plan-hero").scroll_into_view_if_needed(); p.wait_for_timeout(400)
    if re.search(r"₩|\$\s?\d{2,}", p.inner_text("#plan-body")):
        problems.append("an amount is shown in the plan")
    if "Price in DM" not in p.inner_text(".timeline"):
        problems.append("no DM price pointer in the timeline")
    p.screenshot(path=str(DL / "glowdayseoul-live-mobile.png"))

    p.fill("#unlock-email", "beta@glowdayseoul.com")
    p.click("#unlock-form button[type=submit]"); p.wait_for_timeout(800)
    if p.locator(".kcard").count() != 8:
        problems.append("not 8 cards after unlock")

    picks = p.locator(".pick").count()
    if picks != 40:
        problems.append(f"picks {picks}")

    # Korean outside the DMs / cards
    leaked = p.evaluate("""() => {
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null); const out=[]; let n;
      while ((n = w.nextNode())) { const el=n.parentElement;
        if(!el || el.closest('[data-ko]')) continue;
        const s=getComputedStyle(el); if(s.display==='none'||s.visibility==='hidden') continue;
        if(/[\\uac00-\\ud7a3]/.test(n.textContent)) out.push(n.textContent.trim().slice(0,40)); }
      return out; }""")
    if leaked:
        problems.append(f"Hangul leaked: {leaked[:4]}")
    if "muse" in p.content().lower():
        problems.append("muse reference present")

    # utm captured for events
    utm = p.evaluate("() => { const q = JSON.parse(localStorage.getItem('gds.events')||'[]'); return q.length ? q[q.length-1].utm : null; }")
    if not utm or utm.get("source") != "instagram":
        problems.append(f"utm not captured: {utm}")

    overflow = p.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
    if overflow > 1:
        problems.append(f"mobile overflow {overflow}px")
    if errs:
        problems.append(f"console: {errs[:3]}")
    m.close()

    # ── desktop ──────────────────────────────────────────────────────────
    d = b.new_context(viewport={"width": 1440, "height": 900})
    q = d.new_page()
    derr = []
    q.on("console", lambda x: derr.append(x.text) if x.type == "error" else None)
    q.on("pageerror", lambda e: derr.append(str(e)))
    q.goto(URL, wait_until="load"); q.wait_for_timeout(500)
    q.click('[data-hood="gangnam"]'); q.wait_for_timeout(200)
    for s in ("color", "headspa", "nails", "oliveyoung", "makeup"):
        q.click(f'[data-service="{s}"]'); q.wait_for_timeout(80)
    q.click("#quiz-continue"); q.wait_for_timeout(250)
    q.click('[data-budget="b350"]'); q.wait_for_timeout(250)
    q.click('[data-pace="slow"]'); q.click('[data-comfort="comfortable"]'); q.wait_for_timeout(150)
    q.click("#quiz-build"); q.wait_for_timeout(900)
    q.locator(".plan-hero").scroll_into_view_if_needed(); q.wait_for_timeout(400)
    q.screenshot(path=str(DL / "glowdayseoul-live-desktop.png"))
    q.evaluate("() => window.scrollTo(0,0)"); q.wait_for_timeout(300)
    q.screenshot(path=str(DL / "glowdayseoul-live-hero.png"))
    if derr:
        problems.append(f"console(desktop): {derr[:3]}")
    d.close()
    b.close()

print(json.dumps({"problems": problems}, ensure_ascii=False, indent=1))
print("RESULT:", "PASS" if not problems else "FAIL")
