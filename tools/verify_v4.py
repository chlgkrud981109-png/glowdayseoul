#!/usr/bin/env python3
"""Playwright walk-through + screenshots for Glow Day Seoul v4 (clean) preview."""
import asyncio, json, os, sys
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8801/'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/tmp/gds-v4-clean-shots'
LIVE = BASE.startswith('http') and '127.0.0.1' not in BASE
os.makedirs(OUT, exist_ok=True)


async def main():
    errors, requests_failed = [], []
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                                        is_mobile=True, has_touch=True,
                                        user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1')
        page = await ctx.new_page()
        page.on('console', lambda m: errors.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
        page.on('requestfailed', lambda r: requests_failed.append(f'{r.url} {r.failure}'))

        await page.goto(BASE, wait_until='networkidle')
        await page.wait_for_function('window.__GDS_READY__ === true', timeout=20000)
        info = await page.evaluate('''() => ({
            source: window.__GDS_CATALOG_SOURCE__,
            hoods: document.querySelectorAll('.hood-card').length,
            hoodCards: [...document.querySelectorAll('.hood-card')].map(c => c.innerText.replace(/\\n+/g, ' | ')),
            view: document.body.getAttribute('data-view'),
            tabbarHidden: document.getElementById('tabbar').hidden,
            title: document.title,
            hasCoral: /E86F52|F07A5C/i.test(document.documentElement.outerHTML),
            oldIcons: document.querySelectorAll('img[src*="v4-ico"], img[src*="hero-hanbok"]').length,
            eyebrow: document.querySelectorAll('.eyebrow').length
        })''')
        print('HOME', json.dumps(info, ensure_ascii=False))
        await page.screenshot(path=f'{OUT}/v4-clean-s1-390.png')
        await page.screenshot(path=f'{OUT}/v4-s1-home-390-full.png', full_page=True)

        # S1 → S2
        await page.click('.hood-card[data-hood="seongsu"]')
        await page.wait_for_selector('#view-duration:not([hidden])')
        await page.wait_for_timeout(350)
        s2 = await page.evaluate('''() => ({
            hood: document.getElementById('dur-hood').innerText,
            title: document.getElementById('dur-title').innerText,
            rows: [...document.querySelectorAll('.dur-card')].map(c => c.innerText.replace(/\\n+/g, ' | '))
        })''')
        print('DURATION', json.dumps(s2, ensure_ascii=False))
        await page.screenshot(path=f'{OUT}/v4-clean-s2-390.png')
        await page.screenshot(path=f'{OUT}/v4-s2-duration-390-full.png', full_page=True)

        # S2 → S3
        await page.click('.dur-card[data-dur="half"]')
        await page.wait_for_selector('#view-day:not([hidden])')
        await page.mouse.move(2, 2)
        await page.wait_for_timeout(350)
        day = await page.evaluate('''() => ({
            title: document.getElementById('day-title').innerText,
            range: document.getElementById('day-range').innerText,
            stops: [...document.querySelectorAll('.stop-card')].map(c => c.innerText.replace(/\\n+/g, ' | ')),
            cta: document.getElementById('copy-all-label').innerText,
            seeAll: document.getElementById('see-all-label').innerText,
            taxi: document.getElementById('open-taxi').innerText,
            tabbarHidden: document.getElementById('tabbar').hidden
        })''')
        print('DAY', json.dumps(day, ensure_ascii=False))
        await page.screenshot(path=f'{OUT}/v4-clean-s3-390.png')
        await page.screenshot(path=f'{OUT}/v4-s3-day-390-full.png', full_page=True)

        # copy all 3 DMs
        await page.click('#copy-all')
        await page.wait_for_timeout(300)
        toast = await page.evaluate("() => document.getElementById('toast').innerText")
        print('TOAST_COPY_ALL', toast)
        await page.screenshot(path=f'{OUT}/v4-s3-day-copied-390.png')
        await page.wait_for_selector('#toast', state='hidden', timeout=6000)

        # PDP
        await page.click('.stop-card >> nth=0')
        await page.wait_for_selector('#pdp-backdrop:not([hidden])')
        await page.wait_for_timeout(350)
        pdp = await page.evaluate("() => document.getElementById('pdp-body').innerText.replace(/\\n+/g,' | ').slice(0, 500)")
        print('PDP', pdp)
        await page.screenshot(path=f'{OUT}/v4-clean-pdp-390.png')
        await page.click('#pdp-close')
        await page.wait_for_timeout(250)

        # Change-slot picker via PDP
        await page.click('.stop-card >> nth=0')
        await page.wait_for_selector('#pdp-backdrop:not([hidden])')
        await page.click('.pdp-change')
        await page.wait_for_selector('#pick-backdrop:not([hidden])')
        await page.wait_for_timeout(300)
        await page.screenshot(path=f'{OUT}/v4-picker-390.png')
        await page.click('#pick-close')
        await page.wait_for_timeout(200)

        # Explore
        await page.click('#see-all')
        await page.wait_for_selector('#view-explore:not([hidden])')
        await page.mouse.move(2, 2)
        await page.wait_for_timeout(350)
        ex = await page.evaluate('''() => ({
            title: document.getElementById('ex-title').innerText,
            sub: document.getElementById('ex-sub').innerText,
            count: document.getElementById('ex-count').innerText,
            rows: document.querySelectorAll('.ex-row').length,
            first: document.querySelector('.ex-row') ? document.querySelector('.ex-row').innerText.replace(/\\n+/g,' | ') : null
        })''')
        print('EXPLORE', json.dumps(ex, ensure_ascii=False))
        await page.screenshot(path=f'{OUT}/v4-clean-explore-390.png')
        await page.screenshot(path=f'{OUT}/v4-explore-390-full.png', full_page=True)

        # All Seoul
        await page.click('#ex-scope-all')
        await page.wait_for_timeout(250)
        allc = await page.evaluate("() => document.getElementById('ex-count').innerText")
        print('EXPLORE_ALL', allc)
        await page.click('#ex-scope-hood')

        # Filter sheet
        await page.click('#ex-filter')
        await page.wait_for_selector('#opt-backdrop:not([hidden])')
        await page.wait_for_timeout(350)
        await page.screenshot(path=f'{OUT}/v4-options-390.png')
        await page.click('[data-opt-cat="color"]')
        await page.wait_for_timeout(200)
        c2 = await page.evaluate("() => document.getElementById('ex-count').innerText")
        print('EXPLORE_FILTER_COLOR', c2)
        await page.click('#opt-apply')
        await page.wait_for_timeout(250)

        # Explore row → PDP
        await page.click('.ex-row-btn >> nth=0')
        await page.wait_for_selector('#pdp-backdrop:not([hidden])')
        await page.wait_for_timeout(350)
        await page.screenshot(path=f'{OUT}/v4-explore-pdp-390.png')
        await page.click('#pdp-close')
        await page.wait_for_timeout(200)

        # Taxi sheet from My Day
        await page.click('#tab-day')
        await page.wait_for_selector('#view-day:not([hidden])')
        await page.click('#open-taxi')
        await page.wait_for_selector('#taxi-backdrop:not([hidden])')
        await page.wait_for_timeout(350)
        taxi = await page.evaluate("() => document.getElementById('taxi-card').innerText.replace(/\\n+/g,' | ')")
        print('TAXI', taxi)
        await page.screenshot(path=f'{OUT}/v4-taxi-390.png')
        await page.click('#taxi-close')
        await page.wait_for_timeout(200)

        # Haetae tab
        await page.click('#tab-haetae')
        await page.wait_for_selector('#view-haetae:not([hidden])')
        await page.wait_for_timeout(300)
        await page.screenshot(path=f'{OUT}/v4-haetae-390.png')
        await page.click('#haetae-quick .chip >> nth=0')
        await page.wait_for_timeout(350)
        hlog = await page.evaluate("() => document.getElementById('haetae-log').innerText.replace(/\\n+/g,' | ').slice(0,420)")
        print('HAETAE', hlog)
        await page.screenshot(path=f'{OUT}/v4-haetae-answer-390.png')

        # add to my day
        await page.click('[data-action="add-plan"]')
        await page.wait_for_selector('#view-day:not([hidden])')
        await page.wait_for_timeout(300)
        day2 = await page.evaluate("() => document.getElementById('day-range').innerText + ' / ' + document.getElementById('day-title').innerText")
        print('DAY_AFTER_HAETAE', day2)
        await page.screenshot(path=f'{OUT}/v4-day-2-3h-390.png')

        # full day duration
        await page.click('#tab-home')
        await page.wait_for_selector('#view-home:not([hidden])')
        await page.click('.hood-card[data-hood="seongsu"]')
        await page.wait_for_selector('#view-duration:not([hidden])')
        await page.click('.dur-card[data-dur="full"]')
        await page.wait_for_selector('#view-day:not([hidden])')
        await page.wait_for_timeout(300)
        full = await page.evaluate("() => document.getElementById('day-range').innerText + ' | ' + document.querySelectorAll('.stop-card').length + ' stops | ' + document.getElementById('copy-all-label').innerText")
        print('DAY_FULL', full)
        await page.screenshot(path=f'{OUT}/v4-day-full-390-full.png', full_page=True)

        # Desktop
        ctx2 = await browser.new_context(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)
        page2 = await ctx2.new_page()
        page2.on('console', lambda m: errors.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
        page2.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
        await page2.goto(BASE, wait_until='networkidle')
        await page2.wait_for_function('window.__GDS_READY__ === true', timeout=20000)
        await page2.wait_for_timeout(400)
        await page2.screenshot(path=f'{OUT}/v4-clean-s1-desktop.png')
        await page2.click('.hood-card[data-hood="seongsu"]')
        await page2.wait_for_selector('#view-duration:not([hidden])')
        await page2.click('.dur-card[data-dur="half"]')
        await page2.wait_for_selector('#view-day:not([hidden])')
        await page2.wait_for_timeout(350)
        await page2.screenshot(path=f'{OUT}/v4-s3-day-desktop.png')
        await page2.click('#see-all')
        await page2.wait_for_selector('#view-explore:not([hidden])')
        await page2.wait_for_timeout(350)
        await page2.screenshot(path=f'{OUT}/v4-explore-desktop.png')

        await browser.close()

    print('ERRORS', len(errors), errors[:10])
    print('REQ_FAILED', len(requests_failed), requests_failed[:10])
    sys.exit(1 if errors else 0)

asyncio.run(main())
