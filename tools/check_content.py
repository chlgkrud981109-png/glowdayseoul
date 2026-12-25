#!/usr/bin/env python3
"""Static preflight for CI (no browser needed).

Fails the build if
  - the venue list is not exactly 40 (4 areas x 5 categories x 2),
  - the 8 show-this cards or the 5 booking DM templates went missing,
  - any Korean text appears in index.html, style.css or app.js (it belongs only in
    data.js -> cards / dm / comfortTail, and in the UI only inside [data-ko]),
  - the Muse prototype's name is still referenced anywhere.
"""
import json
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
HANGUL = re.compile(r"[\uac00-\ud7a3]")
problems = []

data = (ROOT / "data.js").read_text(encoding="utf-8")
html = (ROOT / "index.html").read_text(encoding="utf-8")
css = (ROOT / "style.css").read_text(encoding="utf-8")
app = (ROOT / "app.js").read_text(encoding="utf-8")

venues = len(re.findall(r"\{\s*hood:", data))
if venues != 40:
    problems.append(f"venues: {venues} (expected 40)")

for hood in ("seongsu", "hongdae", "myeongdong", "gangnam"):
    n = len(re.findall(r"hood: '" + hood + r"',\s*cat:", data))
    if n != 10:
        problems.append(f"{hood}: {n} venues (expected 10)")

cards = len(re.findall(r"\{\s*id: 'c\d'", data))
if cards != 8:
    problems.append(f"show-this cards: {cards} (expected 8)")

dm = len(re.findall(r"^\s{4}\w+: \{\n\s+ko: '안녕하세요", data, re.M))
if dm != 5:
    problems.append(f"DM templates: {dm} (expected 5)")

for name, blob in (("index.html", html), ("style.css", css), ("app.js", app)):
    # strip comments, then look for Hangul
    text = re.sub(r"/\*.*?\*/", "", blob, flags=re.S)
    text = re.sub(r"^\s*//.*$", "", text, flags=re.M)
    if HANGUL.search(text):
        line = next(i + 1 for i, l in enumerate(text.splitlines()) if HANGUL.search(l))
        problems.append(f"{name}: Korean text outside data.js (line {line})")

for name, blob in (("index.html", html), ("app.js", app), ("style.css", css)):
    if re.search(r"muse", blob, re.I):
        problems.append(f"{name}: still references the Muse prototype")

if "glowdayseoul.pages.dev" not in html:
    problems.append("index.html: canonical/og URL missing")

# ── Traveler Guides + crawl files ─────────────────────────────────────────
guides = ROOT / "guides"
for slug in ("seoul-kbeauty-day-itinerary", "how-to-book-seoul-salons"):
    path = guides / (slug + ".html")
    if not path.exists():
        problems.append(f"guides/{slug}.html missing")
        continue
    page = path.read_text(encoding="utf-8")
    canonical = f"https://glowdayseoul.pages.dev/guides/{slug}"
    if f'<link rel="canonical" href="{canonical}">' not in page:
        problems.append(f"guides/{slug}.html: canonical missing or wrong")
    if '<meta name="description"' not in page:
        problems.append(f"guides/{slug}.html: meta description missing")
    if re.search(r"muse", page, re.I):
        problems.append(f"guides/{slug}.html: references the Muse prototype")
    blocks = re.findall(r'<script type="application/ld\+json">(.*?)</script>', page, re.S)
    if not blocks:
        problems.append(f"guides/{slug}.html: JSON-LD missing")
    else:
        try:
            graph = json.loads(blocks[0]).get("@graph", [])
            types = {node.get("@type") for node in graph}
            for need in ("Article", "FAQPage"):
                if need not in types:
                    problems.append(f"guides/{slug}.html: JSON-LD {need} missing")
        except Exception as exc:
            problems.append(f"guides/{slug}.html: JSON-LD invalid ({exc})")

sitemap = (ROOT / "sitemap.xml").read_text(encoding="utf-8")
for loc in ("https://glowdayseoul.pages.dev/",
            "https://glowdayseoul.pages.dev/guides/seoul-kbeauty-day-itinerary",
            "https://glowdayseoul.pages.dev/guides/how-to-book-seoul-salons"):
    if f"<loc>{loc}</loc>" not in sitemap:
        problems.append(f"sitemap.xml: missing {loc}")
robots = (ROOT / "robots.txt").read_text(encoding="utf-8")
if "Sitemap: https://glowdayseoul.pages.dev/sitemap.xml" not in robots or "Disallow: /api/" not in robots:
    problems.append("robots.txt: sitemap pointer or /api/ disallow missing")
if "/guides/" not in html:
    problems.append("index.html: no link to /guides/ for crawlers")

print("\n".join(f"FAIL {p}" for p in problems) if problems else "content preflight OK (40 venues, 8 cards, 5 DMs, English-only UI, 2 guides + sitemap)")
sys.exit(1 if problems else 0)
