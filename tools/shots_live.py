#!/usr/bin/env python3
"""Screenshots of the deployed site for the report — run after a deploy.

  python3 tools/shots_live.py https://glowdayseoul.pages.dev/

Writes, into ../downloads:
  glowdayseoul-compact-hero.png    phone, first screen: hero + all four hoods
  glowdayseoul-compact-mobile.png  phone, the plan summary and the timeline
  glowdayseoul-compact-plan.png    desktop, the plan summary and the timeline
  glowdayseoul-compact-picks.png   phone, the 40-salon list
"""
import pathlib, sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "https://glowdayseoul.pages.dev/"
ROOT = pathlib.Path(__file__).resolve().parent.parent
DL = ROOT.parents[1] / "downloads"
DL.mkdir(exist_ok=True)


def build(page, hood="seongsu", services=("color", "headspa", "nails"), budget="b200",
          pace="balanced", comfort="none"):
    page.click(f'[data-hood="{hood}"]')
    page.wait_for_timeout(200)
    for s in services:
        page.click(f'[data-service="{s}"]')
        page.wait_for_timeout(80)
    page.click("#quiz-continue")
    page.wait_for_timeout(200)
    page.click(f'[data-budget="{budget}"]')
    page.wait_for_timeout(200)
    page.click(f'[data-pace="{pace}"]')
    page.click(f'[data-comfort="{comfort}"]')
    page.wait_for_timeout(150)
    page.click("#quiz-build")
    page.wait_for_timeout(900)


with sync_playwright() as pw:
    b = pw.chromium.launch()

    m = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                      is_mobile=True, has_touch=True)
    p = m.new_page()
    p.goto(URL, wait_until="load")
    p.wait_for_timeout(900)
    p.screenshot(path=str(DL / "glowdayseoul-compact-hero.png"))

    build(p, hood="hongdae")
    p.evaluate("document.querySelector('#plan').scrollIntoView({behavior:'instant', block:'start'})")
    p.wait_for_timeout(500)
    p.screenshot(path=str(DL / "glowdayseoul-compact-mobile.png"))

    p.locator("#picks").scroll_into_view_if_needed()
    p.wait_for_timeout(500)
    p.evaluate("window.scrollBy(0, -70)")
    p.wait_for_timeout(300)
    p.screenshot(path=str(DL / "glowdayseoul-compact-picks.png"))
    m.close()

    d = b.new_context(viewport={"width": 1440, "height": 900})
    q = d.new_page()
    q.goto(URL, wait_until="load")
    q.wait_for_timeout(700)
    build(q, hood="gangnam", services=("color", "headspa", "nails", "makeup"), budget="b350")
    q.evaluate("document.querySelector('#plan').scrollIntoView({behavior:'instant', block:'start'})")
    q.wait_for_timeout(500)
    q.screenshot(path=str(DL / "glowdayseoul-compact-plan.png"))
    d.close()
    b.close()

for f in sorted(DL.glob("glowdayseoul-compact-*.png")):
    print(f.name, f"{f.stat().st_size / 1024:.0f}KB")
