#!/usr/bin/env python3
"""Shows what the budget engine picks for the same neighbourhood across the four bands."""
import pathlib, re
from playwright.sync_api import sync_playwright

URL = (pathlib.Path(__file__).resolve().parent.parent / "index.html").as_uri()
with sync_playwright() as pw:
    b = pw.chromium.launch()
    c = b.new_context(viewport={"width": 1280, "height": 900})
    p = c.new_page()
    for hood in ("seongsu", "gangnam"):
        for bud in ("u100", "b200", "b350", "plus"):
            p.goto(URL); p.evaluate("localStorage.clear()"); p.reload(); p.wait_for_timeout(220)
            p.click(f'[data-hood="{hood}"]'); p.wait_for_timeout(100)
            for s in ("color", "headspa"):
                p.click(f'[data-service="{s}"]'); p.wait_for_timeout(50)
            p.click("#quiz-continue"); p.wait_for_timeout(120)
            p.click(f'[data-budget="{bud}"]'); p.wait_for_timeout(120)
            p.click('[data-pace="balanced"]'); p.click('[data-comfort="none"]'); p.wait_for_timeout(80)
            p.click("#quiz-build"); p.wait_for_timeout(500)
            stats = p.inner_text(".plan-stats").replace("\n", " | ")
            total = re.search(r"\$[\d,]+ – \$[\d,]+|\$[\d,]+", stats).group(0)
            names = [n.strip() for n in p.locator(".timeline .venue-name").all_inner_texts()]
            check = p.inner_text(".plan-check").replace("\n", " ")[:110]
            print(f"{hood:9s} {bud:5s} {total:12s} {names}\n{'':16s}{check}")
            # for a 2-stop plan only the first two stops matter; unlock to see all
    b.close()
