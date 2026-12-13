#!/usr/bin/env python3
"""Edge-case sweep: 4 neighbourhoods x 4 budget bands, 5 services, unlock, restore."""
import pathlib, json, re
from playwright.sync_api import sync_playwright

URL = (pathlib.Path(__file__).resolve().parent.parent / "index.html").as_uri()
problems = []
with sync_playwright() as pw:
    b = pw.chromium.launch()
    c = b.new_context(viewport={"width": 390, "height": 844})
    p = c.new_page()
    errs = []
    p.on("pageerror", lambda e: errs.append(str(e)))
    for hood in ["seongsu", "hongdae", "myeongdong", "gangnam"]:
        for bud in ["u100", "b200", "b350", "plus"]:
            p.goto(URL); p.evaluate("localStorage.clear()"); p.reload(); p.wait_for_timeout(250)
            p.click(f'[data-hood="{hood}"]'); p.wait_for_timeout(120)
            for s in ("color", "headspa", "nails", "oliveyoung", "makeup"):
                p.click(f'[data-service="{s}"]'); p.wait_for_timeout(50)
            p.click('[data-service="photo"]'); p.wait_for_timeout(80)   # 6th must be refused
            sel = p.locator('.opt.is-selected[data-service]').count()
            if sel != 5:
                problems.append(f"{hood}/{bud}: six services accepted ({sel})")
            p.click("#quiz-continue"); p.wait_for_timeout(120)
            p.click(f'[data-budget="{bud}"]'); p.wait_for_timeout(120)
            p.click('[data-pace="packed"]'); p.click('[data-comfort="comfortable"]'); p.wait_for_timeout(80)
            p.click("#quiz-build"); p.wait_for_timeout(600)
            stops = p.locator(".timeline .stop").count()
            if stops != 6:
                problems.append(f"{hood}/{bud}: stops {stops} (4 booked + Olive Young + lunch = 6)")
            pills = p.inner_text(".plan-pills")
            if re.search(r"₩|\$\s?\d{2,}", pills):
                problems.append(f"{hood}/{bud}: an amount is shown")
            if "stops" not in pills:
                problems.append(f"{hood}/{bud}: plan pill row missing")
            if "Price in DM" not in p.inner_text(".timeline"):
                problems.append(f"{hood}/{bud}: DM price pointer missing")
            if p.locator(".timeline .venue-name").count() != 4:
                problems.append(f"{hood}/{bud}: preview venues {p.locator('.timeline .venue-name').count()}")
            p.fill("#unlock-email", "a@b.co"); p.click("#unlock-form button[type=submit]"); p.wait_for_timeout(500)
            dm = p.locator(".dm-card").count()
            ven = p.locator(".timeline .venue").count()
            if dm != 4:
                problems.append(f"{hood}/{bud}: dm cards {dm}")
            if ven != 8:
                problems.append(f"{hood}/{bud}: full-kit venues {ven} (4 booked stops x 2)")
            rec = p.inner_text(".plan-hero").split("\n")[0]
            print(f"{hood:10s} {bud:5s} -> {rec[:60]:60s} stops={stops} venues={ven}")
    p.goto(URL); p.wait_for_timeout(500)
    if p.locator("#plan").is_hidden():
        problems.append("plan not restored after reload")
    if errs:
        problems.append(f"pageerrors {errs[:3]}")
    b.close()
print(json.dumps(problems, ensure_ascii=False, indent=1))
print("RESULT:", "PASS" if not problems else "FAIL")
