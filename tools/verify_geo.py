#!/usr/bin/env python3
"""Playwright checks for the IP-country default language (390x844 mobile).

Verifies, against a URL that serves functions/_middleware.js (local
`wrangler pages dev` or live https://glowdayseoul.pages.dev):
  - country → language mapping: KR→ko · JP→ja · CN/TW/HK/MO→zh · else en
    (via ?geo=XX on any deployment, and via the CF-IPCountry header locally)
  - priority: ?lang= → localStorage gds.lang (manual pick) → IP country → en
  - the geo default is NOT written to localStorage; a manual pick in the
    switcher IS saved and survives reloads even when the IP says otherwise
  - no English flash: with a non-English geo default the body is hidden
    from the first paint until the translations are applied
  - guides / api are not rewritten by the middleware
  - console errors = 0

Usage: python3 tools/verify_geo.py [base_url]
"""
import asyncio, json, re, sys
from playwright.async_api import async_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8803/').rstrip('/') + '/'
LOCAL = '127.0.0.1' in BASE or 'localhost' in BASE
LIVE = 'glowdayseoul.pages.dev' in BASE
PROD = LIVE and 'preview.' not in BASE

UA = ('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 '
      '(KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1')

LANG_BY_COUNTRY = {'KR': 'ko', 'JP': 'ja', 'CN': 'zh', 'TW': 'zh', 'HK': 'zh', 'MO': 'zh'}
HTML_LANG = {'en': 'en', 'ko': 'ko', 'zh': 'zh-CN', 'ja': 'ja'}
PILL = {'en': 'EN', 'ko': '한국어', 'zh': '中文', 'ja': '日本語'}
HERO = {
    'en': 'Your Seoul beauty day,\nready to go.',
    'ko': '서울 뷰티 하루,\n다 짜 뒀어요.',
    'zh': '首尔变美一日，\n已经排好了。',
    'ja': 'ソウルの美容デー、\nもう組んであります。',
}

FAILS = []


def check(cond, label, extra=''):
    if cond:
        print(f'  PASS {label}')
    else:
        FAILS.append(label + (f' :: {extra}' if extra else ''))
        print(f'  FAIL {label} {extra}')


async def fresh_ctx(browser, headers=None):
    ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                                    is_mobile=True, has_touch=True, user_agent=UA,
                                    extra_http_headers=headers or {})
    await ctx.add_cookies([{'name': 'gds_seen_splash', 'value': '1', 'url': BASE}])
    return ctx


async def read_state(page):
    return await page.evaluate('''() => {
        const d = document.documentElement;
        const hero = document.querySelector('.home-title');
        const pill = document.getElementById('lang-current');
        return {
            htmlLang: d.getAttribute('lang'),
            geoLang: d.getAttribute('data-geo-lang'),
            geoCountry: d.getAttribute('data-geo-country'),
            lang: window.__GDS_LANG__,
            source: window.__GDS_LANG_SOURCE__,
            initLang: window.__GDS_INITIAL_LANG__,
            initSource: window.__GDS_INITIAL_LANG_SOURCE__,
            pill: pill ? pill.innerText.trim() : null,
            hero: hero ? hero.innerText.trim() : null,
            stored: (function () { try { return localStorage.getItem('gds.lang'); } catch (e) { return 'ERR'; } })(),
            pending: d.classList.contains('gds-i18n-pending'),
            search: location.search,
            title: document.title
        };
    }''')


async def visit(browser, query='', headers=None, stored=None, errors=None):
    ctx = await fresh_ctx(browser, headers)
    if stored is not None:
        await ctx.add_init_script("try { localStorage.setItem('gds.lang', %s); } catch (e) {}" % json.dumps(stored))
    page = await ctx.new_page()
    if errors is not None:
        page.on('console', lambda m: errors.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
    await page.goto(BASE + query, wait_until='domcontentloaded')
    await page.wait_for_function('window.__GDS_READY__ === true', timeout=10000)
    await page.wait_for_timeout(120)
    st = await read_state(page)
    await ctx.close()
    return st


async def main():
    errors = []
    print(f'BASE = {BASE}  (local={LOCAL}, live={LIVE})')
    async with async_playwright() as p:
        browser = await p.chromium.launch()

        # ══ A. country → language (via ?geo= override, works local + live) ════
        print('A. COUNTRY → LANGUAGE (?geo=XX)')
        cases = [('KR', 'ko'), ('JP', 'ja'), ('CN', 'zh'), ('TW', 'zh'), ('HK', 'zh'), ('MO', 'zh'),
                 ('US', 'en'), ('GB', 'en'), ('FR', 'en')]
        for cc, lang in cases:
            st = await visit(browser, f'?geo={cc}', errors=errors)
            ok = (st['geoLang'] == lang and st['geoCountry'] == cc and st['lang'] == lang
                  and st['htmlLang'] == HTML_LANG[lang] and st['hero'] == HERO[lang]
                  and st['pill'] == PILL[lang] and not st['pending'])
            check(ok, f'?geo={cc} → {lang}', json.dumps(st, ensure_ascii=False))
            check(st['stored'] is None, f'?geo={cc} default not saved to localStorage', str(st['stored']))

        # ══ B. real IP country (no override) ═════════════════════════════════
        print('B. REAL IP COUNTRY (no ?geo=, no ?lang=, empty localStorage)')
        st = await visit(browser, '', errors=errors)
        expect = LANG_BY_COUNTRY.get(st['geoCountry'], 'en')
        check(st['lang'] == expect and st['hero'] == HERO[expect],
              f'real IP country "{st["geoCountry"]}" → {expect}', json.dumps(st, ensure_ascii=False))
        cf_present = bool(re.match(r'^[A-Z]{2}$', st['geoCountry'] or ''))
        if LIVE:
            check(cf_present, 'live request has a Cloudflare country', str(st['geoCountry']))

        # ══ C. priority chain ════════════════════════════════════════════════
        print('C. PRIORITY — ?lang= > localStorage gds.lang > IP country > en')
        st = await visit(browser, '?geo=KR&lang=ja')
        check(st['lang'] == 'ja' and st['source'] == 'url' and st['hero'] == HERO['ja'], '?lang=ja beats ?geo=KR', json.dumps(st, ensure_ascii=False))
        st = await visit(browser, '?geo=KR&lang=en')
        check(st['lang'] == 'en' and st['hero'] == HERO['en'], '?lang=en beats ?geo=KR (English override)', json.dumps(st, ensure_ascii=False))
        st = await visit(browser, '?geo=KR', stored='en')
        check(st['lang'] == 'en' and st['source'] == 'stored' and st['hero'] == HERO['en'], 'saved gds.lang=en beats ?geo=KR', json.dumps(st, ensure_ascii=False))
        st = await visit(browser, '?geo=JP', stored='zh')
        check(st['lang'] == 'zh' and st['source'] == 'stored' and st['hero'] == HERO['zh'], 'saved gds.lang=zh beats ?geo=JP', json.dumps(st, ensure_ascii=False))
        st = await visit(browser, '?geo=JP', stored='ko')
        check(st['lang'] == 'ko' and st['source'] == 'stored' and st['hero'] == HERO['ko'], 'saved gds.lang=ko beats ?geo=JP', json.dumps(st, ensure_ascii=False))
        st = await visit(browser, '?geo=KR&lang=zh', stored='ja')
        check(st['lang'] == 'zh' and st['source'] == 'url', '?lang=zh beats a saved gds.lang=ja', json.dumps(st, ensure_ascii=False))

        # ══ D. manual pick in the switcher sticks ═══════════════════════════
        print('D. MANUAL PICK IN THE SWITCHER STICKS OVER THE IP DEFAULT')
        ctx = await fresh_ctx(browser)
        page = await ctx.new_page()
        page.on('console', lambda m: errors.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
        await page.goto(BASE + '?geo=KR', wait_until='domcontentloaded')
        await page.wait_for_function('window.__GDS_READY__ === true', timeout=10000)
        await page.wait_for_timeout(120)
        s0 = await read_state(page)
        check(s0['lang'] == 'ko' and s0['source'] == 'geo' and s0['stored'] is None,
              'first visit from KR → Korean default, nothing saved', json.dumps(s0, ensure_ascii=False))
        await page.click('#lang-btn')
        await page.wait_for_selector('#lang-menu:not([hidden])')
        await page.click('.lang-opt[data-lang="en"]')
        await page.wait_for_timeout(320)
        s1 = await read_state(page)
        check(s1['lang'] == 'en' and s1['hero'] == HERO['en'] and s1['stored'] == 'en',
              'switcher → English saves gds.lang=en', json.dumps(s1, ensure_ascii=False))
        check('lang=' not in s1['search'], 'English swap leaves no ?lang= in the URL', s1['search'])
        await page.reload(wait_until='domcontentloaded')
        await page.wait_for_function('window.__GDS_READY__ === true', timeout=10000)
        await page.wait_for_timeout(120)
        s2 = await read_state(page)
        check(s2['lang'] == 'en' and s2['source'] == 'stored' and s2['hero'] == HERO['en'],
              'reload from ?geo=KR keeps the saved English choice', json.dumps(s2, ensure_ascii=False))
        # switch to Japanese through Settings (radio rows)
        await page.click('.tab[data-tab="settings"]')
        await page.wait_for_timeout(280)
        await page.click('.set-lang[data-lang="ja"]')
        await page.wait_for_timeout(320)
        s3 = await read_state(page)
        check(s3['lang'] == 'ja' and s3['stored'] == 'ja' and s3['hero'] is not None,
              'Settings → 日本語 saves gds.lang=ja', json.dumps(s3, ensure_ascii=False))
        await page.goto(BASE + '?geo=US', wait_until='domcontentloaded')
        await page.wait_for_function('window.__GDS_READY__ === true', timeout=10000)
        await page.wait_for_timeout(120)
        s4 = await read_state(page)
        check(s4['lang'] == 'ja' and s4['source'] == 'stored', 'saved Japanese survives a US geo visit', json.dumps(s4, ensure_ascii=False))
        await ctx.close()

        # ══ E. no English flash before translations are applied ═════════════
        print('E. NO ENGLISH FLASH — body hidden from first paint until translated')
        for cc, lang in [('KR', 'ko'), ('JP', 'ja'), ('TW', 'zh')]:
            ctx = await fresh_ctx(browser)
            page = await ctx.new_page()

            async def slow(route):
                await asyncio.sleep(1.2)
                await route.continue_()
            await page.route(re.compile(r'.*/app\.js.*'), slow)
            nav = asyncio.create_task(page.goto(BASE + f'?geo={cc}', wait_until='domcontentloaded', timeout=20000))
            early = None
            for _ in range(60):
                try:
                    early = await page.evaluate('''() => {
                        if (!document.body) return null;
                        const d = document.documentElement;
                        return { lang: d.getAttribute('lang'), pending: d.classList.contains('gds-i18n-pending'),
                                 vis: getComputedStyle(document.body).visibility,
                                 init: window.__GDS_INITIAL_LANG__, ready: !!window.__GDS_READY__ };
                    }''')
                    if early and early.get('init') and not early.get('ready'):
                        break
                except Exception:
                    pass
                await asyncio.sleep(0.05)
            await nav
            await page.wait_for_function('window.__GDS_READY__ === true', timeout=10000)
            await page.wait_for_timeout(80)
            late = await page.evaluate('''() => ({ pending: document.documentElement.classList.contains('gds-i18n-pending'),
                vis: getComputedStyle(document.body).visibility,
                hero: document.querySelector('.home-title').innerText.trim() })''')
            ok = (early and early['init'] == lang and early['lang'] == HTML_LANG[lang]
                  and early['pending'] and early['vis'] == 'hidden'
                  and not late['pending'] and late['vis'] == 'visible' and late['hero'] == HERO[lang])
            check(ok, f'?geo={cc} ({lang}): hidden before app.js, translated + visible after', json.dumps([early, late], ensure_ascii=False))
            await ctx.close()

        # English default never hides the body
        ctx = await fresh_ctx(browser)
        page = await ctx.new_page()

        async def slow_en(route):
            await asyncio.sleep(1.0)
            await route.continue_()
        await page.route(re.compile(r'.*/app\.js.*'), slow_en)
        nav = asyncio.create_task(page.goto(BASE + '?geo=US', wait_until='domcontentloaded', timeout=20000))
        early = None
        for _ in range(60):
            try:
                early = await page.evaluate('''() => { if (!document.body) return null; const d = document.documentElement;
                    return { pending: d.classList.contains('gds-i18n-pending'), vis: getComputedStyle(document.body).visibility,
                             init: window.__GDS_INITIAL_LANG__, ready: !!window.__GDS_READY__ }; }''')
                if early and early.get('init') and not early.get('ready'):
                    break
            except Exception:
                pass
            await asyncio.sleep(0.05)
        await nav
        check(bool(early) and early['init'] == 'en' and not early['pending'] and early['vis'] == 'visible',
              '?geo=US (en): body stays visible before app.js — no needless blank', json.dumps(early))
        await ctx.close()

        # ══ F. CF-IPCountry header fallback (only when the runtime has no request.cf.country) ══
        if LOCAL and not cf_present:
            print('F. CF-IPCountry HEADER (middleware fallback when request.cf has no country)')
            for cc, lang in [('KR', 'ko'), ('JP', 'ja'), ('CN', 'zh'), ('TW', 'zh'), ('US', 'en')]:
                st = await visit(browser, '', headers={'CF-IPCountry': cc})
                check(st['geoCountry'] == cc and st['geoLang'] == lang and st['lang'] == lang and st['hero'] == HERO[lang],
                      f'CF-IPCountry: {cc} → {lang}', json.dumps(st, ensure_ascii=False))
        else:
            print('F. (skipped: this runtime always provides request.cf.country — header fallback is covered by tools/verify_geo_middleware.mjs)')

        # ══ G. middleware leaves API, guides and assets alone ════════════════
        print('G. API / GUIDES / ASSETS NOT REWRITTEN')
        req = await browser.new_context(extra_http_headers={'CF-IPCountry': 'KR'})
        r_api = await req.request.get(BASE + 'api/shops')
        ct = r_api.headers.get('content-type', '')
        body = await r_api.text()
        is_json = ct.startswith('application/json')
        check(r_api.status == 200 and is_json, '/api/shops still JSON 200 with KR IP', f'{r_api.status} {ct}')
        if is_json:
            j = json.loads(body)
            print('     /api/shops:', {k: j.get(k) for k in ('ok', 'source', 'count')})
            check(j.get('ok') is True and j.get('count') in (40, 107), '/api/shops reports salons', str(j.get('count')))
        r_stats = await req.request.get(BASE + 'api/stats?days=1')
        if LOCAL:
            # wrangler pages dev has no GDS_KV binding: /api/stats answers 503 without it
            check(r_stats.status in (200, 503), '/api/stats answers (200 live / 503 without KV locally)', str(r_stats.status))
        else:
            check(r_stats.status == 200 and (await r_stats.json()).get('ok') is True, '/api/stats 200 ok', str(r_stats.status))
        if PROD:
            r_g = await req.request.get(BASE + 'guides/')
            gtxt = await r_g.text()
            check(r_g.status == 200 and 'data-geo-lang' not in gtxt, '/guides/ 200 and not stamped with geo attributes', str(r_g.status))
            r_s = await req.request.get(BASE + 'sitemap.xml')
            check(r_s.status == 200 and 'seoul-kbeauty-day-itinerary' in (await r_s.text()), 'sitemap.xml 200', str(r_s.status))
            r_r = await req.request.get(BASE + 'robots.txt')
            rt = await r_r.text()
            check(r_r.status == 200 and 'Sitemap:' in rt and 'Disallow: /\n' not in rt, 'robots.txt allows crawling + sitemap', rt[:80])
        await req.close()

        print('errors:', errors)
        check(len(errors) == 0, 'console errors = 0', str(errors[:4]))
        await browser.close()

    print()
    if FAILS:
        print(f'FAILED {len(FAILS)}:')
        for f in FAILS:
            print('  -', f)
        sys.exit(1)
    print('ALL GEO CHECKS PASSED')


asyncio.run(main())
