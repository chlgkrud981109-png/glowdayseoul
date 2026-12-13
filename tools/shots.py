#!/usr/bin/env python3
"""Builds og-image.png and the report screenshots in downloads/."""
import pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / "index.html").as_uri()
DL = ROOT.parents[1] / "downloads"
DL.mkdir(exist_ok=True)


def quiz(page, hood, services, budget, pace, comfort):
    page.click(f'[data-hood="{hood}"]'); page.wait_for_timeout(200)
    for s in services:
        page.click(f'[data-service="{s}"]'); page.wait_for_timeout(80)
    page.wait_for_timeout(120)
    page.click("#quiz-continue"); page.wait_for_timeout(250)
    page.click(f'[data-budget="{budget}"]'); page.wait_for_timeout(250)
    page.click(f'[data-pace="{pace}"]'); page.wait_for_timeout(80)
    page.click(f'[data-comfort="{comfort}"]'); page.wait_for_timeout(120)
    page.click("#quiz-build"); page.wait_for_timeout(800)


with sync_playwright() as pw:
    b = pw.chromium.launch()

    # ── og image ─────────────────────────────────────────────────────────
    og = b.new_page(viewport={"width": 1280, "height": 630})
    og.goto((ROOT / "tools" / "og.html").as_uri(), wait_until="networkidle")
    og.wait_for_timeout(600)
    og.screenshot(path=str(ROOT / "og-image.png"))
    og.close()

    # ── desktop: the whole day, full kit ─────────────────────────────────
    ctx = b.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
    p = ctx.new_page()
    p.goto(URL, wait_until="load"); p.wait_for_timeout(400)
    p.locator("#quiz").scroll_into_view_if_needed(); p.wait_for_timeout(300)
    quiz(p, "seongsu", ["color", "headspa", "nails", "oliveyoung", "makeup"], "b350", "balanced", "none")
    p.evaluate("window.scrollTo(0,0)"); p.wait_for_timeout(200)
    p.locator(".plan-hero").scroll_into_view_if_needed(); p.wait_for_timeout(400)
    p.screenshot(path=str(DL / "glowdayseoul-plan-desktop.png"))
    p.locator(".timeline").screenshot(path=str(DL / "glowdayseoul-timeline-desktop.png"))

    # unlock and capture the DM builder + cards
    p.fill("#unlock-email", "hannah@example.com")
    p.click("#unlock-form button[type=submit]"); p.wait_for_timeout(700)
    p.fill("#dm-name", "Hannah"); p.wait_for_timeout(200)
    p.locator(".dm").scroll_into_view_if_needed(); p.wait_for_timeout(400)
    p.screenshot(path=str(DL / "glowdayseoul-dm-desktop.png"))
    p.locator(".card-grid").first.scroll_into_view_if_needed(); p.wait_for_timeout(400)
    p.screenshot(path=str(DL / "glowdayseoul-cards-desktop.png"))
    p.locator("#picks").scroll_into_view_if_needed(); p.wait_for_timeout(400)
    p.screenshot(path=str(DL / "glowdayseoul-picks-desktop.png"))
    ctx.close()

    # ── mobile: quiz + plan ──────────────────────────────────────────────
    m = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    mp = m.new_page()
    mp.goto(URL, wait_until="load"); mp.wait_for_timeout(400)
    mp.click('[data-hood="myeongdong"]'); mp.wait_for_timeout(300)
    mp.click('[data-service="color"]'); mp.click('[data-service="headspa"]'); mp.click('[data-service="nails"]')
    mp.wait_for_timeout(300)
    mp.screenshot(path=str(DL / "glowdayseoul-quiz-mobile.png"))
    mp.click("#quiz-continue"); mp.wait_for_timeout(250)
    mp.click('[data-budget="b200"]'); mp.wait_for_timeout(250)
    mp.click('[data-pace="balanced"]'); mp.click('[data-comfort="little"]'); mp.wait_for_timeout(150)
    mp.click("#quiz-build"); mp.wait_for_timeout(900)
    mp.locator(".plan-hero").scroll_into_view_if_needed(); mp.wait_for_timeout(400)
    mp.screenshot(path=str(DL / "glowdayseoul-plan-mobile.png"))
    mp.locator(".timeline .stop").nth(1).scroll_into_view_if_needed(); mp.wait_for_timeout(400)
    mp.screenshot(path=str(DL / "glowdayseoul-timeline-mobile.png"))
    m.close()
    b.close()

for f in sorted(DL.glob("glowdayseoul-*.png")):
    print(f.name, f"{f.stat().st_size/1024:.0f}KB")
print("og:", (ROOT / "og-image.png").stat().st_size)
