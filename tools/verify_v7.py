#!/usr/bin/env python3
"""Playwright checks for the Glow Day Seoul v7 UI (390x844, 4 languages in parallel).

Usage: python3 tools/verify_v7.py [base_url]
Set PW_CHANNEL=chrome to use an installed Chrome instead of Playwright's Chromium.
"""
import asyncio, os, re, sys
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8802/'
LANGS = ['en', 'ko', 'zh', 'ja']
FAILS, COUNT = [], [0]


def check(cond, label, extra=''):
    COUNT[0] += 1
    if not cond:
        FAILS.append(label)
        print('  FAIL', label, extra)


async def run(browser, lang):
    ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    await ctx.add_cookies([{'name': 'gds_seen_splash', 'value': '1', 'url': BASE}])
    p = await ctx.new_page()
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    ok = lambda c, label, extra='': check(c, f'[{lang}] {label}', extra)
    names = lambda sel: p.locator(sel).all_inner_texts()

    async def tab(name):
        await p.click(f'.tab[data-tab="{name}"]')

    async def no_overflow(label):
        ok(await p.evaluate('document.documentElement.scrollWidth') <= 390, f'no overflow: {label}')

    async def gone(sel):
        await p.wait_for_selector(sel, state='hidden', timeout=2000)

    async def ready(url):
        await p.goto(url)
        await p.wait_for_function('window.__GDS_READY__')
        await p.evaluate('navigator.clipboard.writeText = t => { window.__t = t; return Promise.resolve(); }')

    await ready(f'{BASE}?lang={lang}')
    shops = {s['id']: s for s in (await p.evaluate("fetch('/api/shops').then(r => r.json())"))['shops']}

    # Home: the whole default day sits above the main button without scrolling
    ok(await p.locator('#route-list .day-step').count() == 3, 'default day has 3 stops')
    box = await p.locator('#route-list').bounding_box()
    cta = await p.locator('#save-plan').bounding_box()
    ok(box['y'] + box['height'] <= cta['y'], 'route visible above the CTA')
    ok(await names('#route-list .step-time') == ['10:00', '11:30', '13:30'], 'times 10:00 / 11:30 / 13:30')
    await no_overflow('home')
    small = await p.evaluate('''[...document.querySelectorAll('.hood-chip,.mod-chip,#route-list .text-act,#save-plan')]
        .filter(e => e.getBoundingClientRect().height < 42).map(e => e.innerText)''')
    ok(not small, 'touch targets at least 42px', small)

    # every area fills the route
    for area in await p.eval_on_selector_all('.hood-chip', 'a => a.map(b => b.dataset.homeHood)'):
        await p.click(f'.hood-chip[data-home-hood="{area}"]')
        ok(await p.locator('#route-list .day-step').count() == 3, f'area {area} fills 3 stops')
        ok(await p.get_attribute(f'.hood-chip[data-home-hood="{area}"]', 'aria-checked') == 'true', f'area {area} selected')
    await p.click('.hood-chip[data-home-hood="hongdae"]')

    # treatments toggle; nothing on disables the main button
    for cat in ['color', 'headspa', 'nails']:
        await p.click(f'[data-mod-toggle="{cat}"]')
    ok(await p.is_disabled('#save-plan') and await p.is_visible('#route-empty'), 'empty state')
    for cat in ['color', 'headspa', 'nails', 'photo']:
        await p.click(f'[data-mod-toggle="{cat}"]')
    ok(await p.locator('#route-list .day-step').count() == 4, '4 stops after adding photo')

    # change a salon: sorting and selection
    await p.click('#route-list [data-change="headspa"]')
    ids = lambda: p.eval_on_selector_all('#cat-list .cat-row', 'a => a.map(b => b.dataset.catpick)')
    rows = await ids()
    counts = [shops[i]['review_count'] if shops[i]['review_count'] is not None else -1 for i in rows]
    ok(counts == sorted(counts, reverse=True), 'most reviewed order')
    await p.click('[data-catsort="rating"]')
    rates = [shops[i]['rating'] if shops[i]['rating'] is not None else -1 for i in await ids()]
    ok(rates == sorted(rates, reverse=True), 'top rated order')
    await p.click(f'[data-catpick="{rows[1]}"]')
    await gone('#cat-backdrop')
    ok(await p.locator(f'#route-list [data-open="{rows[1]}"]').count() == 1, 'picked salon is in the route')

    # save, then each stop shows a booking route that exists for that salon
    await p.click('#save-plan')
    ok(await p.is_visible('#view-plan') and await p.locator('#plan-list .step').count() == 4, 'plan opens with 4 stops')
    await no_overflow('plan')

    async def booking_ok(scope, label):
        for a in await p.eval_on_selector_all(scope, 'a => a.map(b => [b.dataset.shop, b.dataset.action, b.getAttribute("href")])'):
            s = shops[a[0]]
            want = ['book', s['bookingUrl']] if s.get('bookingUrl') else ['ig-dm', 'https://ig.me/m/' + s['ig']]
            ok(a[1:] == want, f'{label}: booking target for {a[0]}', a)
    await booking_ok('#plan-list a.btn', 'plan')
    # name and date once: every Korean message carries them
    await p.click('#trip-row')
    await p.fill('#trip-name', 'Emma')
    await p.click('#party-up')
    await p.click('#trip-form [type="submit"]')
    await gone('#trip-backdrop')
    await p.click('#plan-list .step-shop >> nth=0')
    dm = await p.inner_text('.dm-text')
    ok('Emma' in dm and '[이름]' not in dm and '2명' in dm, 'message carries name and party', dm)
    # leaving for a booking page and coming back asks once, and yes marks the stop
    await p.evaluate("document.addEventListener('click', e => { if (e.target.closest('#pdp-bar a')) e.preventDefault(); }, { once: true })")
    await p.click('#pdp-bar a.btn')
    await p.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    ok(await p.is_visible('#ask-sheet'), 'asks about the booking on return')
    await p.wait_for_timeout(400)
    await p.click('#ask-yes')
    await gone('#ask-backdrop')
    ok(await p.locator('#plan-list .is-booked').count() == 1 and await p.locator('#crossing .is-done').count() == 1, 'stop booked, one stretch walked')
    await p.click('#plan-list [data-card]')
    ok('Emma' in await p.inner_text('.phrase-ko'), 'arrival card carries the name')
    for kind in ['late', 'skin', 'pay', 'taxi']:
        await p.click(f'[data-kind="{kind}"]')
        ok(len(await p.inner_text('#taxi-card')) > 10, f'card {kind}')
    await p.click('#taxi-close')
    await gone('#taxi-backdrop')
    await p.reload()
    await p.wait_for_function('window.__GDS_READY__')
    await tab('plan')
    ok(await p.locator(f'#plan-list [data-open="{rows[1]}"]').count() == 1, 'plan survives reload')
    ok(await p.locator('#plan-list .is-booked').count() == 1, 'booking survives reload')
    await p.click('#plan-list [data-remove="photo"]')
    ok(await p.locator('#plan-list .step').count() == 3, 'remove a stop')

    # taxi
    await p.click('#open-taxi')
    first = await p.get_attribute('#taxi-stops .is-active', 'data-tshop')
    ok(await p.inner_text('.taxi-name') == shops[first]['ko'], 'taxi card shows the Korean name')
    await p.click('#taxi-close')
    await gone('#taxi-backdrop')

    # search, filter, detail, Instagram-only salons
    await tab('search')
    ok(await p.locator('#search-list .sx-row').count() == len(shops), 'search lists every salon')
    await no_overflow('search')
    await p.click('#search-hoods [data-sxhood="gangnam"]')
    ok(await p.locator('#search-list .sx-row').count() == sum(s['hood'] == 'gangnam' for s in shops.values()), 'area filter')
    await p.click('#search-hoods [data-sxhood="all"]')
    await p.click('#search-filter')
    await p.click('[data-flag="online"]')
    await p.click('#opt-apply')
    await gone('#opt-backdrop')
    ok(await p.locator('#search-list .sx-row').count() == sum(bool(s['online_booking']) for s in shops.values()), 'online booking filter')
    await p.click('#search-filter')
    await p.click('[data-flag="online"]')
    await p.click('#opt-apply')
    await gone('#opt-backdrop')
    await p.evaluate('navigator.clipboard.writeText = t => { window.__t = t; return Promise.resolve(); }; window.open = () => null')
    ig_only = [s for s in shops.values() if s['ig'] and not s.get('bookingUrl')]
    seen = {}
    for s in ig_only:
        seen.setdefault(s['cat'], s)
    picks = list(seen.values())[:2]
    for s in picks:
        await p.click(f'.sx-row-main[data-open="{s["id"]}"]')
        await booking_ok('#pdp-bar a.btn', 'detail')
        await p.click('.dm-head [data-action="dm"]')
        ok(s['ko'] in await p.evaluate('window.__t'), 'copied message names the salon')
        await p.evaluate("window.__t = ''; document.addEventListener('click', e => { if (e.target.closest('#pdp-bar a')) e.preventDefault(); }, { once: true })")
        await p.click('#pdp-bar a.btn')
        ok(s['ko'] in await p.evaluate('window.__t'), 'Instagram button copies the message first')
        await p.click('#pdp-bar [data-action="add-plan"]')
        ok(await p.locator('#pdp-bar [data-action="change-slot"]').count() == 1, 'detail switches to Change once added')
        await p.click('#pdp-close')
        await gone('#pdp-backdrop')

    # drag a sheet down to close, Escape to close
    await p.click('#search-list .sx-row-main >> nth=0')
    await p.wait_for_timeout(400)
    g = await p.locator('#pdp-sheet .sheet-grip').bounding_box()
    await p.mouse.move(195, g['y'] + 10)
    await p.mouse.down()
    await p.mouse.move(195, g['y'] + 220, steps=6)
    await p.mouse.up()
    await gone('#pdp-backdrop')
    await p.click('#search-list .sx-row-main >> nth=1')
    await p.keyboard.press('Escape')
    await gone('#pdp-backdrop')

    # no untranslated interface copy outside English
    if lang != 'en':
        left = []
        for name in ['home', 'plan', 'search', 'settings']:
            await tab(name)
            text = await p.evaluate('''() => [...document.querySelectorAll('main .btn, main .text-act, main h1, main h2, .home-cta .btn, .tab')]
                .filter(e => e.offsetParent).map(e => e.innerText)''')
            left += [t for t in text if re.fullmatch(r"[A-Za-z ,&'-]{3,}", t.strip())]
        ok(not left, 'interface translated', left)
    await tab('settings')
    await no_overflow('settings')
    ok(not errors, 'no console errors', errors)
    await ctx.close()


async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(channel=os.environ.get('PW_CHANNEL') or None)
        await asyncio.gather(*(run(browser, lang) for lang in LANGS))
        await browser.close()
    print(f'{COUNT[0] - len(FAILS)}/{COUNT[0]} checks passed')
    sys.exit(1 if FAILS else 0)

asyncio.run(main())
