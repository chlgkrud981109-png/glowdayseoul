#!/usr/bin/env python3
"""Playwright walk-through + screenshots for Glow Day Seoul v5 (Discover-first) preview.

Usage: python3 tools/verify_v5.py [base_url] [out_dir]
"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8801/'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/tmp/gds-v5-shots'
os.makedirs(OUT, exist_ok=True)

FAILS = []


def check(cond, label, extra=''):
    if cond:
        print(f'  PASS {label}')
    else:
        FAILS.append(label + (f' :: {extra}' if extra else ''))
        print(f'  FAIL {label} {extra}')


async def txt(page, sel):
    return (await page.evaluate("(s) => { const e = document.querySelector(s); return e ? e.innerText.replace(/\\s*\\n+\\s*/g, ' | ').trim() : null; }", sel))


async def main():
    errors, requests_failed = [], []
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                                        is_mobile=True, has_touch=True,
                                        user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1')
        page = await ctx.new_page()
        # skip the first-visit splash so the existing v5 walk-through starts on Discover
        await ctx.add_cookies([{'name': 'gds_seen_splash', 'value': '1', 'url': BASE}])
        page.on('console', lambda m: errors.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
        page.on('requestfailed', lambda r: requests_failed.append(f'{r.url} {r.failure}'))

        await page.goto(BASE, wait_until='networkidle')
        await page.wait_for_function('window.__GDS_READY__ === true', timeout=20000)
        await page.wait_for_timeout(400)

        # ── 1. DISCOVER first screen ────────────────────────────────────────
        print('DISCOVER')
        info = await page.evaluate('''() => ({
            view: document.body.getAttribute('data-view'),
            source: window.__GDS_CATALOG_SOURCE__,
            pill1: document.getElementById('pill-line1').innerText,
            pill2: document.getElementById('pill-line2').innerText,
            heroTitle: (document.getElementById('hero-title') || {}).innerText,
            heroNames: (document.querySelector('.hero-names') || {}).innerText,
            heroMeta: (document.querySelector('.hero-meta') || {}).innerText.replace(/\\s*\\n+\\s*/g, ' '),
            steps: [...document.querySelectorAll('.hero-step')].map(e => e.innerText.replace(/\\s*\\n+\\s*/g, ' | ')),
            cta: (document.getElementById('hero-cta') || {}).innerText,
            courses: [...document.querySelectorAll('.course-card')].map(e => e.innerText.replace(/\\s*\\n+\\s*/g, ' | ')),
            top: [...document.querySelectorAll('.top-row')].map(e => e.innerText.replace(/\\s*\\n+\\s*/g, ' | ')),
            topTitle: document.getElementById('top-title').innerText,
            browse: document.getElementById('browse-all').innerText.replace(/\\s+/g, ' '),
            chips: [...document.querySelectorAll('.cat-chip')].map(e => e.innerText),
            tabHidden: document.getElementById('tabbar').hidden,
            tabs: [...document.querySelectorAll('.tab')].map(e => e.innerText.trim()),
            activeTab: (document.querySelector('.tab.is-active') || {}).innerText,
            searchPh: document.getElementById('ds-search').placeholder,
            ctaBottom: Math.round(document.getElementById('hero-cta').getBoundingClientRect().bottom),
            scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth,
            hasCoral: /E86F52|F07A5C/i.test(document.documentElement.outerHTML),
            oldIcons: document.querySelectorAll('img[src*="v4-ico"], img[src*="hero-hanbok"]:not(.splash-art)').length,
            eyebrow: document.querySelectorAll('.eyebrow').length
        })''')
        print(json.dumps(info, ensure_ascii=False, indent=1))
        check(info['view'] == 'discover', 'view is discover')
        check(info['source'] == 'kv', 'catalog from KV /api/shops')
        check(info['pill1'] == 'Seongsu · Half day', 'pill line1 Seongsu · Half day', info['pill1'])
        check(info['pill2'] == '3 stops · Edit plan', 'pill line2 3 stops · Edit plan', info['pill2'])
        check(info['heroTitle'] == 'Seongsu 1-Day Glow', 'hero title Seongsu 1-Day Glow', info['heroTitle'])
        check(len(info['steps']) == 3 and 'ColorLover' in info['steps'][0] and 'Day’er' in info['steps'][1] and '5x5 Nail Studio' in info['steps'][2],
              'hero timeline = ColorLover → Day’er → 5x5', str(info['steps']))
        check(info['steps'][0].startswith('10:00') and info['steps'][1].startswith('11:30') and info['steps'][2].startswith('13:30'),
              'hero timeline times 10:00 / 11:30 / 13:30', str(info['steps']))
        check(info['cta'] == 'Open plan & Copy Korean DMs', 'hero CTA label', info['cta'])
        check(len(info['courses']) == 4, '4 course cards', str(len(info['courses'])))
        for name in ['Seongsu Colour & Head Spa', 'Hongdae K-Beauty Makeover', 'Myeongdong Express Glow', 'Gangnam Skin & Glass Nail']:
            check(any(name in c for c in info['courses']), f'course card: {name}')
        check(all('★' in c and 'stops' in c for c in info['courses']), 'course cards show ★ + stops/time')
        check(info['topTitle'] == 'Top-rated in Seongsu', 'top-rated section title', info['topTitle'])
        check(len(info['top']) == 5, '5 top-rated rows', str(len(info['top'])))
        check('★' in info['top'][0] and '5.0' in info['top'][0] and '(1,380)' in info['top'][0], 'top row shows ★ 5.0 (1,380)', info['top'][0])
        check(info['browse'] == 'Browse all 107 salons →', 'browse all label', info['browse'])
        check(info['chips'] == ['All', 'Personal colour', 'Head spa', 'Nails', 'Makeup', 'Photo'], 'category chips', str(info['chips']))
        check(info['searchPh'] == 'Search salons, treatments, or areas...', 'search placeholder', info['searchPh'])
        check(info['tabHidden'] is False and info['tabs'] == ['Discover', 'My Day', 'Haetae'], 'tab bar visible on first screen', str(info['tabs']))
        check('Discover' in (info['activeTab'] or ''), 'Discover tab active')
        check(info['scrollW'] <= info['innerW'], 'no horizontal overflow', f"{info['scrollW']} > {info['innerW']}")
        check(not info['hasCoral'] and info['oldIcons'] == 0 and info['eyebrow'] == 0, 'no coral / old icons / eyebrow labels')
        print('  hero CTA bottom at', info['ctaBottom'], '(tab bar top = 786)')
        await page.screenshot(path=f'{OUT}/v5-discover-390.png')
        await page.screenshot(path=f'{OUT}/v5-discover-390-full.png', full_page=True)

        # course cards: 224px snap cards, 2nd peeking; sticky pill survives scroll
        lay = await page.evaluate('''() => {
            const cards = [...document.querySelectorAll('.course-card')].map(c => Math.round(c.getBoundingClientRect().left) + ':' + Math.round(c.getBoundingClientRect().width));
            return { cards, rowW: Math.round(document.getElementById('course-row').getBoundingClientRect().width) };
        }''')
        print('  COURSE CARDS', json.dumps(lay))
        check(lay['cards'][0] == '20:224', 'course card 224px at 20px inset', str(lay['cards']))
        check(int(lay['cards'][1].split(':')[0]) < 390, 'second course card peeks (horizontal swipe)', str(lay['cards']))
        await page.evaluate("window.scrollTo({top: 560, behavior: 'instant'})")
        await page.wait_for_timeout(350)
        stick = await page.evaluate('''() => ({ scrolled: document.getElementById('site-head').classList.contains('is-scrolled'),
            pillTop: Math.round(document.getElementById('plan-pill').getBoundingClientRect().top),
            headH: Math.round(document.getElementById('site-head').getBoundingClientRect().height) })''')
        print('  STICKY', json.dumps(stick))
        check(stick['scrolled'] and -2 <= stick['pillTop'] <= 16, 'plan pill stays sticky on scroll', str(stick))
        await page.screenshot(path=f'{OUT}/v5-discover-scrolled-390.png')
        await page.evaluate("window.scrollTo({top: 0, behavior: 'instant'})")
        await page.wait_for_timeout(300)

        # ── 2. PLAN SHEET (pill) — instant change ───────────────────────────
        print('PLAN SHEET')
        await page.click('#plan-pill')
        await page.wait_for_selector('#plan-backdrop:not([hidden])')
        await page.wait_for_timeout(400)
        sheet = await page.evaluate('''() => ({
            title: document.getElementById('plan-title').innerText,
            hoods: [...document.querySelectorAll('.plan-hood')].map(b => b.getAttribute('data-plan-hood') + ':' + b.getAttribute('aria-checked')),
            durs: [...document.querySelectorAll('.plan-dur')].map(b => b.getAttribute('data-plan-dur') + ':' + b.getAttribute('aria-checked')),
            apply: document.getElementById('plan-apply').innerText
        })''')
        print(json.dumps(sheet, ensure_ascii=False))
        check(sheet['title'] == 'Plan your day', 'plan sheet title', sheet['title'])
        check(sheet['hoods'] == ['seongsu:true', 'hongdae:false', 'myeongdong:false', 'gangnam:false'], 'hood tiles + selection', str(sheet['hoods']))
        check(sheet['durs'] == ['2-3h:false', 'half:true', 'full:false'], 'duration rows + selection', str(sheet['durs']))
        await page.screenshot(path=f'{OUT}/v5-sheet-390.png')

        await page.click('[data-plan-hood="hongdae"]')
        await page.wait_for_timeout(200)
        await page.click('[data-plan-dur="full"]')
        await page.wait_for_timeout(250)
        changed = await page.evaluate('''() => ({
            pill1: document.getElementById('pill-line1').innerText,
            pill2: document.getElementById('pill-line2').innerText,
            heroTitle: document.getElementById('hero-title').innerText,
            topTitle: document.getElementById('top-title').innerText,
            topFirst: (document.querySelector('.top-row') || {}).innerText ? document.querySelector('.top-row').innerText.replace(/\\s*\\n+\\s*/g, ' | ') : '',
            steps: document.querySelectorAll('.hero-step').length,
            apply: document.getElementById('plan-apply').innerText,
            sheetOpen: !document.getElementById('plan-backdrop').hidden
        })''')
        print('AFTER_CHANGE', json.dumps(changed, ensure_ascii=False))
        check(changed['sheetOpen'], 'sheet stays open while feed updates')
        check(changed['pill1'] == 'Hongdae · Full day' and changed['pill2'] == '5 stops · Edit plan', 'pill updates instantly', f"{changed['pill1']} / {changed['pill2']}")
        check(changed['heroTitle'] == 'Hongdae Full-Day Glow' and changed['steps'] == 5, 'hero updates instantly', f"{changed['heroTitle']} {changed['steps']}")
        check(changed['topTitle'] == 'Top-rated in Hongdae' and 'Vivid Hue' in changed['topFirst'], 'top-rated list updates instantly', changed['topFirst'])
        await page.screenshot(path=f'{OUT}/v5-sheet-changed-390.png')
        await page.click('#plan-apply')
        await page.wait_for_selector('#view-day:not([hidden])')
        await page.wait_for_timeout(350)
        check(await txt(page, '#day-title') == 'Hongdae Full-Day Glow', 'apply opens My Day with Hongdae Full-Day Glow', str(await txt(page, '#day-title')))
        check(await page.evaluate("document.querySelectorAll('.stop-card').length") == 5, 'full day = 5 stops')

        # back to Seongsu · Half day for the main My Day shot
        await page.click('#plan-pill')
        await page.wait_for_selector('#plan-backdrop:not([hidden])')
        await page.click('[data-plan-hood="seongsu"]')
        await page.wait_for_timeout(150)
        await page.click('[data-plan-dur="half"]')
        await page.wait_for_timeout(150)
        await page.click('#plan-apply')
        await page.wait_for_selector('#view-day:not([hidden])')
        await page.wait_for_timeout(350)

        # ── 3. MY DAY ───────────────────────────────────────────────────────
        print('MY DAY')
        day = await page.evaluate('''() => ({
            title: document.getElementById('day-title').innerText,
            kicker: document.getElementById('day-kicker').innerText,
            range: document.getElementById('day-range').innerText,
            stops: [...document.querySelectorAll('.stop-card')].map(c => c.innerText.replace(/\\s*\\n+\\s*/g, ' | ')),
            cta: document.getElementById('copy-all-label').innerText,
            seeAll: document.getElementById('see-all-label').innerText,
            taxi: document.getElementById('open-taxi').innerText,
            tabHidden: document.getElementById('tabbar').hidden,
            activeTab: (document.querySelector('.tab.is-active') || {}).innerText
        })''')
        print(json.dumps(day, ensure_ascii=False, indent=1))
        check(day['title'] == 'Seongsu 1-Day Glow', 'My Day title', day['title'])
        check(len(day['stops']) == 3 and '10:00' in day['stops'][0] and 'ColorLover' in day['stops'][0], 'stop 1 10:00 ColorLover', day['stops'][0] if day['stops'] else '')
        check('11:30' in day['stops'][1] and 'Day’er Seongsu' in day['stops'][1], 'stop 2 11:30 Day’er Seongsu', day['stops'][1] if len(day['stops']) > 1 else '')
        check('13:30' in day['stops'][2] and '5x5 Nail Studio' in day['stops'][2], 'stop 3 13:30 5x5 Nail Studio', day['stops'][2] if len(day['stops']) > 2 else '')
        check(day['range'] == '3 stops · 10:00 – 14:30', 'My Day range', day['range'])
        check(day['cta'] == 'Copy all 3 Korean DMs', 'copy-all label', day['cta'])
        check(day['seeAll'] == 'Browse all 24 in Seongsu', 'browse-all-in-hood label', day['seeAll'])
        check(day['tabHidden'] is False and 'My Day' in day['activeTab'], 'My Day tab active + tab bar visible')
        await page.screenshot(path=f'{OUT}/v5-myday-390.png')
        await page.screenshot(path=f'{OUT}/v5-myday-390-full.png', full_page=True)

        await page.click('#copy-all')
        await page.wait_for_timeout(300)
        toast = await txt(page, '#toast')
        print('TOAST', toast)
        check(toast is not None and 'Korean DMs copied' in toast, 'copy all toast', str(toast))
        await page.wait_for_selector('#toast', state='hidden', timeout=6000)

        # ── 4. PDP → picker ─────────────────────────────────────────────────
        print('PDP / PICKER')
        await page.click('.stop-card >> nth=0')
        await page.wait_for_selector('#pdp-backdrop:not([hidden])')
        await page.wait_for_timeout(350)
        pdp = await txt(page, '#pdp-body')
        print('PDP:', pdp[:220])
        check('ColorLover' in pdp and '컬러버' in pdp and 'Quoted in DM' in pdp and 'Korean DM' in pdp, 'PDP content (name, ko, price in DM, DM)')
        check('Change this slot' in pdp, 'PDP change-slot link')
        await page.screenshot(path=f'{OUT}/v5-pdp-390.png')
        await page.click('.pdp-change')
        await page.wait_for_selector('#pick-backdrop:not([hidden])')
        await page.wait_for_timeout(350)
        pick = await page.evaluate("() => ({title: document.getElementById('pick-title').innerText, rows: document.querySelectorAll('.pick-row').length})")
        print('PICKER', json.dumps(pick, ensure_ascii=False))
        check(pick['title'].startswith('Change') and pick['rows'] > 1, 'change-slot picker opens', str(pick))
        await page.screenshot(path=f'{OUT}/v5-picker-390.png')
        await page.click('#pick-close')
        await page.wait_for_timeout(250)

        # ── 5. Taxi sheet ───────────────────────────────────────────────────
        print('TAXI')
        await page.click('#open-taxi')
        await page.wait_for_selector('#taxi-backdrop:not([hidden])')
        await page.wait_for_timeout(350)
        taxi = await txt(page, '#taxi-card')
        print('TAXI:', taxi)
        check('컬러버' in taxi and '성수역' in taxi, 'taxi card Korean name + station', str(taxi))
        await page.screenshot(path=f'{OUT}/v5-taxi-390.png')
        await page.click('#taxi-close')
        await page.wait_for_timeout(250)

        # ── 6. Explore (from My Day) ────────────────────────────────────────
        print('EXPLORE')
        await page.click('#see-all')
        await page.wait_for_selector('#view-explore:not([hidden])')
        await page.wait_for_timeout(350)
        ex = await page.evaluate('''() => ({
            title: document.getElementById('ex-title').innerText,
            sub: document.getElementById('ex-sub').innerText,
            count: document.getElementById('ex-count').innerText,
            rows: document.querySelectorAll('.ex-row').length,
            activeTab: (document.querySelector('.tab.is-active') || {}).innerText
        })''')
        print(json.dumps(ex, ensure_ascii=False))
        check(ex['title'] == 'Seongsu salons' and ex['count'] == '24 salons' and ex['rows'] == 24, 'Explore opens in Seongsu (24)', str(ex))
        await page.screenshot(path=f'{OUT}/v5-explore-390.png')
        await page.click('#ex-scope-all')
        await page.wait_for_timeout(300)
        check(await txt(page, '#ex-count') == '107 salons', 'Explore All Seoul = 107 salons', str(await txt(page, '#ex-count')))
        await page.click('#ex-scope-hood')
        await page.wait_for_timeout(200)
        await page.click('#ex-filter')
        await page.wait_for_selector('#opt-backdrop:not([hidden])')
        await page.wait_for_timeout(350)
        await page.screenshot(path=f'{OUT}/v5-explore-options-390.png')
        await page.click('[data-opt-cat="color"]')
        await page.wait_for_timeout(200)
        print('  color filter count:', await txt(page, '#ex-count'))
        await page.click('#opt-apply')
        await page.wait_for_timeout(250)
        await page.click('.ex-row-btn >> nth=0')
        await page.wait_for_selector('#pdp-backdrop:not([hidden])')
        await page.wait_for_timeout(350)
        pdp2 = await txt(page, '#pdp-body')
        check('Quoted in DM' in pdp2, 'Explore row → PDP opens')
        await page.screenshot(path=f'{OUT}/v5-explore-pdp-390.png')
        await page.click('#pdp-close')
        await page.wait_for_timeout(200)
        await page.click('#ex-back')
        await page.wait_for_timeout(300)
        check(await page.evaluate("document.body.getAttribute('data-view')") == 'day', 'Explore Back → returns to My Day')

        # ── 7. Discover search + chips (+ Add to My Day) ────────────────────
        print('DISCOVER SEARCH / CHIPS')
        await page.click('#tab-discover')
        await page.wait_for_selector('#view-discover:not([hidden])')
        await page.wait_for_timeout(300)
        await page.fill('#ds-search', 'makeup')
        await page.wait_for_timeout(500)
        sr = await page.evaluate('''() => ({
            feedHidden: document.getElementById('ds-feed').hidden,
            resHidden: document.getElementById('ds-results').hidden,
            title: document.getElementById('ds-res-title').innerText,
            count: document.getElementById('ds-res-count').innerText,
            rows: document.querySelectorAll('.ds-row').length,
            first: (document.querySelector('.ds-row') || {}).innerText ? document.querySelector('.ds-row').innerText.replace(/\\s*\\n+\\s*/g, ' | ') : '',
            addLabel: (document.querySelector('.ds-add') || {}).innerText
        })''')
        print(json.dumps(sr, ensure_ascii=False))
        check(sr['feedHidden'] and not sr['resHidden'], 'typing switches Discover to results mode')
        check(sr['rows'] > 0 and 'makeup' in sr['title'].lower() and sr['addLabel'] == '+ Add', 'search results + + Add button', str(sr))
        await page.screenshot(path=f'{OUT}/v5-discover-search-390.png')
        first_add = await page.evaluate("document.querySelector('.ds-add').getAttribute('data-add')")
        await page.click('.ds-add >> nth=0')
        await page.wait_for_timeout(300)
        toast2 = await txt(page, '#toast')
        print('ADD TOAST:', toast2)
        check(toast2 is not None and ('Added to My Day' in toast2 or 'added ' in toast2), 'Add to My Day toast', str(toast2))
        check(await page.evaluate("document.querySelector('.ds-add').innerText") == 'In My Day', 'Add button flips to In My Day')
        await page.click('#tab-day')
        await page.wait_for_selector('#view-day:not([hidden])')
        await page.wait_for_timeout(300)
        day2 = await page.evaluate('''() => ({
            title: document.getElementById('day-title').innerText,
            pill1: document.getElementById('pill-line1').innerText,
            stops: [...document.querySelectorAll('.stop-card')].map(c => c.innerText.replace(/\\s*\\n+\\s*/g, ' | ')),
            cta: document.getElementById('copy-all-label').innerText
        })''')
        print('DAY AFTER ADD', json.dumps(day2, ensure_ascii=False))
        first_name = sr['first'].split(' | ')[0]
        check(any(first_name in s for s in day2['stops']), 'added salon appears in My Day', str(day2['stops']))
        check(day2['title'] == 'Seongsu Full-Day Glow' and len(day2['stops']) == 5, 'adding a Makeup salon switches plan to Full day', day2['title'])
        # reset to Seongsu · Half day
        await page.click('#plan-pill')
        await page.wait_for_selector('#plan-backdrop:not([hidden])')
        await page.click('[data-plan-dur="half"]')
        await page.wait_for_timeout(150)
        await page.click('#plan-apply')
        await page.wait_for_timeout(300)

        await page.click('#tab-discover')
        await page.wait_for_selector('#view-discover:not([hidden])')
        await page.wait_for_timeout(250)
        await page.click('#ds-clear')
        await page.wait_for_timeout(300)
        check(await page.evaluate("document.getElementById('ds-feed').hidden") is False, '× clears search and returns to feed')
        try:
            await page.wait_for_selector('#toast', state='hidden', timeout=5000)
        except Exception:
            pass

        await page.click('.cat-chip[data-chip="headspa"]')
        await page.wait_for_timeout(350)
        ch = await page.evaluate('''() => ({title: document.getElementById('ds-res-title').innerText, count: document.getElementById('ds-res-count').innerText, rows: document.querySelectorAll('.ds-row').length})''')
        print('CHIP', json.dumps(ch, ensure_ascii=False))
        check(ch['title'] == 'Head spa' and ch['rows'] > 0, 'Head spa chip filters salons', str(ch))
        await page.screenshot(path=f'{OUT}/v5-discover-chip-390.png')
        await page.click('.cat-chip[data-chip="all"]')
        await page.wait_for_timeout(300)
        check(await page.evaluate("document.getElementById('ds-feed').hidden") is False, 'All chip returns to feed')

        # ── 8. Course card → My Day ─────────────────────────────────────────
        print('COURSE TAP')
        await page.click('.course-open >> nth=1')
        await page.wait_for_selector('#view-day:not([hidden])')
        await page.wait_for_timeout(400)
        cm = await page.evaluate('''() => ({
            title: document.getElementById('day-title').innerText,
            kicker: document.getElementById('day-kicker').innerText,
            pill1: document.getElementById('pill-line1').innerText,
            pill2: document.getElementById('pill-line2').innerText,
            range: document.getElementById('day-range').innerText,
            stops: [...document.querySelectorAll('.stop-card')].map(c => c.innerText.replace(/\\s*\\n+\\s*/g, ' | ')),
            cta: document.getElementById('copy-all-label').innerText,
            seeAll: document.getElementById('see-all-label').innerText
        })''')
        print(json.dumps(cm, ensure_ascii=False, indent=1))
        check(cm['title'] == 'Hongdae K-Beauty Makeover', 'course tap opens My Day with course title', cm['title'])
        check(len(cm['stops']) == 4 and 'LOWE Hongik Univ.' in cm['stops'][0] and 'by.B makeup' in cm['stops'][1], 'course stops = LOWE → by.B makeup → …', str(cm['stops'][:2]))
        check(cm['pill1'] == 'Hongdae · Half day' and cm['pill2'] == '4 stops · Edit plan', 'pill reflects course', f"{cm['pill1']} / {cm['pill2']}")
        check(cm['cta'] == 'Copy all 4 Korean DMs', 'copy label for 4 stops', cm['cta'])
        await page.screenshot(path=f'{OUT}/v5-course-myday-390.png')

        # course card marked current on Discover
        await page.click('#tab-discover')
        await page.wait_for_selector('#view-discover:not([hidden])')
        await page.wait_for_timeout(300)
        cur = await page.evaluate("(() => { const c = document.querySelector('.course-card.is-current'); return c ? c.getAttribute('data-course-card') : null; })()")
        check(cur == 'hongdae-kbeauty-makeover', 'current course marked on Discover', str(cur))
        await page.screenshot(path=f'{OUT}/v5-discover-course-active-390.png')

        # Browse all 107 → Explore (All Seoul) → back to Discover
        await page.click('#browse-all')
        await page.wait_for_selector('#view-explore:not([hidden])')
        await page.wait_for_timeout(350)
        ex2 = await page.evaluate('''() => ({title: document.getElementById('ex-title').innerText, count: document.getElementById('ex-count').innerText, active: (document.querySelector('.tab.is-active') || {}).innerText})''')
        print('EXPLORE FROM DISCOVER', json.dumps(ex2, ensure_ascii=False))
        check(ex2['title'] == 'All Seoul salons' and ex2['count'] == '107 salons', 'Browse all 107 → Explore All Seoul', str(ex2))
        await page.click('#ex-back')
        await page.wait_for_timeout(300)
        check(await page.evaluate("document.body.getAttribute('data-view')") == 'discover', 'Explore Back → returns to Discover')

        # ── 9. Haetae ───────────────────────────────────────────────────────
        print('HAETAE')
        await page.click('#tab-haetae')
        await page.wait_for_selector('#view-haetae:not([hidden])')
        await page.wait_for_timeout(300)
        await page.screenshot(path=f'{OUT}/v5-haetae-390.png')
        await page.click('#haetae-quick .chip >> nth=0')
        await page.wait_for_timeout(350)
        hlog = await txt(page, '#haetae-log')
        check(hlog is not None and 'Korean DM' in hlog, 'Haetae answers with plan + DM')
        await page.click('[data-action="add-plan"]')
        await page.wait_for_selector('#view-day:not([hidden])')
        await page.wait_for_timeout(300)
        print('  day after haetae:', await txt(page, '#day-title'), '/', await txt(page, '#day-range'))

        # ── 10. Desktop ─────────────────────────────────────────────────────
        print('DESKTOP')
        ctx2 = await browser.new_context(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)
        page2 = await ctx2.new_page()
        page2.on('console', lambda m: errors.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
        page2.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
        await page2.goto(BASE, wait_until='networkidle')
        await page2.wait_for_function('window.__GDS_READY__ === true', timeout=20000)
        await page2.wait_for_timeout(500)
        ow = await page2.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        check(ow <= 0, 'desktop: no horizontal overflow', str(ow))
        await page2.screenshot(path=f'{OUT}/v5-discover-desktop.png')

        await browser.close()

    print('FAILED CHECKS:', len(FAILS))
    for f in FAILS:
        print('  -', f)
    print('ERRORS', len(errors), errors[:10])
    print('REQ_FAILED', len(requests_failed), requests_failed[:10])
    sys.exit(1 if (errors or FAILS) else 0)


asyncio.run(main())
