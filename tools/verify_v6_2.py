#!/usr/bin/env python3
"""Playwright checks for Glow Day Seoul v6.2 preview (390x844).

Walks: cloud splash · 4-tab shell · Home (hero avatar, single-row region rail,
focused/expanding regions, module cards with picked salon, salon sheet with
search + Most reviewed/Top rated/Name sort, mark toggle, Change shop picker,
save) · My Plan (DMs, taxi, remove) · Search (107 KV salons, region chips,
filter sheet, PDP, + Add) · Settings x4 languages (region names, sheet labels,
no splash replay button, info sheets) · persistence · overflow & console errors.
Writes the report screenshots into OUT:
  v6-2-home-ko-390.png · v6-2-cat-sheet-ko-390.png · v6-2-search-ko-390.png ·
  v6-2-plan-ko-390.png · v6-2-settings-ko-390.png (+ EN/ZH/JA extras)

Usage: python3 tools/verify_v6_2.py [base_url] [out_dir]
"""
import asyncio, os, sys, json
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8802/'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/tmp/gds-v6-shots'
os.makedirs(OUT, exist_ok=True)

UA = ('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 '
      '(KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1')

FAILS = []


def check(cond, label, extra=''):
    if cond:
        print(f'  PASS {label}')
    else:
        FAILS.append(label + (f' :: {extra}' if extra else ''))
        print(f'  FAIL {label} {extra}')


async def txt(page, sel):
    return await page.evaluate(
        "(s) => { const e = document.querySelector(s); return e ? e.innerText.replace(/\\s*\\n+\\s*/g, ' | ').trim() : null; }", sel)


async def overflow(page):
    return await page.evaluate('''() => ({
        sw: document.documentElement.scrollWidth, bw: document.body.scrollWidth, iw: window.innerWidth
    })''')


async def no_overflow(page, label):
    o = await overflow(page)
    check(o['sw'] <= o['iw'] and o['bw'] <= o['iw'], f'no horizontal overflow — {label}', json.dumps(o))


async def new_ctx(browser):
    ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                                    is_mobile=True, has_touch=True, user_agent=UA,
                                    permissions=['clipboard-read', 'clipboard-write'])
    await ctx.add_cookies([{'name': 'gds_seen_splash', 'value': '1', 'url': BASE}])
    return ctx


async def tab(page, name):
    await page.click(f'.tab[data-tab="{name}"]')
    await page.wait_for_timeout(260)


async def hide_toast(page):
    await page.evaluate("() => { const t = document.getElementById('toast'); if (t) t.hidden = true; }")


async def rail_click(page, region):
    """Scroll the single-row rail horizontally until the chip is visible, then click it."""
    await page.evaluate(
        "(id) => { const b = document.querySelector('.hood-chip[data-home-hood=\"' + id + '\"]'); if (b) b.scrollIntoView({inline: 'center', block: 'nearest'}); }", region)
    await page.wait_for_timeout(160)
    await page.click(f'.hood-chip[data-home-hood="{region}"]')
    await page.wait_for_timeout(280)


async def step_names(page, scope='#route-list'):
    return await page.evaluate(
        "(s) => [...document.querySelectorAll(s + ' .step-name')].map(x => x.innerText)", scope)


async def main():
    errors = []
    async with async_playwright() as p:
        browser = await p.chromium.launch()

        # ══ A. SPLASH ═══════════════════════════════════════════════════════
        print('A. SPLASH (cloud art, no overlay title)')
        ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                                        is_mobile=True, has_touch=True, user_agent=UA)
        page = await ctx.new_page()
        page.on('console', lambda m: errors.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
        await page.goto(BASE + '?splash=1', wait_until='domcontentloaded')
        await page.wait_for_timeout(260)
        sp = await page.evaluate('''() => {
            const s = document.getElementById('splash'); const img = document.getElementById('splash-art');
            return {
                splashVisible: !!s && !s.hidden,
                titleEl: !!document.getElementById('splash-title'),
                imgSrc: img ? img.currentSrc : '', nw: img ? img.naturalWidth : 0, nh: img ? img.naturalHeight : 0,
                imgAlt: img ? img.getAttribute('alt') : '',
                inner: s ? s.innerText.trim() : '',
                line: (document.getElementById('splash-line') || {}).innerText || '',
                sw: document.documentElement.scrollWidth, iw: window.innerWidth
            };
        }''')
        check(sp['splashVisible'], 'splash visible on ?splash=1 at 260ms')
        check(not sp['titleEl'], 'no #splash-title overlay element')
        check('Glow Day Seoul' not in sp['inner'], 'no duplicate "Glow Day Seoul" text over the art', sp['inner'])
        check(sp['inner'] == sp['line'] and len(sp['line']) > 5, 'only the one tiny line inside splash', sp['inner'])
        check('hero-hanbok-4-splash.webp?v=20261226d' in sp['imgSrc'], 'splash art is the cloud webp', sp['imgSrc'])
        check(sp['nw'] == 720 and sp['nh'] == 1280, 'splash art 720x1280', f"{sp['nw']}x{sp['nh']}")
        check(sp['imgAlt'] == 'Glow Day Seoul', 'alt text kept for accessibility', sp['imgAlt'])
        check(sp['sw'] <= sp['iw'], 'splash no horizontal overflow')
        mid = await page.evaluate("() => ({hidden: document.getElementById('splash').hidden})")
        check(not mid['hidden'], 'splash still up at ~260ms (1.2s hold)')
        await page.screenshot(path=f'{OUT}/v6-2-splash-390.png')
        await page.wait_for_timeout(1400)
        after = await page.evaluate('''() => ({hidden: document.getElementById('splash').hidden,
            cookie: document.cookie, bodyCls: document.body.className})''')
        check(after['hidden'], 'splash auto-closed after 1.2s + 0.3s fade')
        check('gds_seen_splash=1' in after['cookie'], 'cookie gds_seen_splash=1 set', after['cookie'])
        check('splash-open' not in after['bodyCls'], 'body scroll unlocked')
        await page.goto(BASE, wait_until='domcontentloaded')
        await page.wait_for_timeout(320)
        re = await page.evaluate("() => ({hidden: document.getElementById('splash').hidden, ready: window.__GDS_READY__})")
        check(re['hidden'], 'revisit within 24h → splash not shown', json.dumps(re))
        # tap skips
        ctx2 = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                                         is_mobile=True, has_touch=True, user_agent=UA)
        p2 = await ctx2.new_page()
        await p2.goto(BASE + '?splash=1', wait_until='domcontentloaded')
        await p2.wait_for_timeout(200)
        await p2.click('#splash')
        await p2.wait_for_timeout(450)
        skip = await p2.evaluate("() => ({hidden: document.getElementById('splash').hidden, cookie: document.cookie})")
        check(skip['hidden'] and 'gds_seen_splash=1' in skip['cookie'], 'tap anywhere skips splash immediately', json.dumps(skip))
        await ctx2.close()
        await ctx.close()

        # ══ B. HOME — hero, region rail, module cards ═══════════════════════
        print('B. HOME — hero · region rail · module cards')
        ctx = await new_ctx(browser)
        page = await ctx.new_page()
        page.on('console', lambda m: errors.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
        await page.goto(BASE, wait_until='domcontentloaded')
        await page.wait_for_function('window.__GDS_READY__ === true', timeout=8000)
        await page.wait_for_timeout(350)
        boot = await page.evaluate('''() => ({
            view: document.body.getAttribute('data-view'), src: window.__GDS_CATALOG_SOURCE__,
            tabs: [...document.querySelectorAll('.tab')].map(b => b.innerText.replace(/\\s+/g, ' ').trim()),
            tabCols: getComputedStyle(document.querySelector('.tabbar-inner')).gridTemplateColumns.split(' ').length,
            hero: (() => { const h = document.querySelector('.home-hero'); const a = document.querySelector('.home-avatar'); return h ? {avatar: !!a, loaded: !!a && a.complete && a.naturalWidth > 0, nw: a ? a.naturalWidth : 0, title: document.querySelector('.home-title').innerText, kicker: document.querySelector('.home-kicker').innerText} : null; })(),
            hoodTiles: document.querySelectorAll('.hood-tile, .hood-tile-img, .hood-grid').length,
            hoodImgs: [...document.querySelectorAll('img')].map(i => i.getAttribute('src') || '').filter(s => /v4-hood|hood-/i.test(s)),
            chips: [...document.querySelectorAll('#home-hoods .hood-chip')].map(b => b.innerText.replace(/\\s+/g, ' ').trim()),
            chipIds: [...document.querySelectorAll('#home-hoods .hood-chip')].map(b => b.dataset.homeHood),
            checked: [...document.querySelectorAll('#home-hoods .hood-chip[aria-checked="true"]')].map(b => b.dataset.homeHood),
            activeStyle: (() => { const b = document.querySelector('#home-hoods .hood-chip.is-active'); if (!b) return null; const cs = getComputedStyle(b); return {bg: cs.backgroundColor, color: cs.color}; })(),
            rail: (() => { const r = document.getElementById('home-hoods'); const cs = getComputedStyle(r); const chips = [...r.querySelectorAll('.hood-chip')]; const last = chips[chips.length - 1].getBoundingClientRect(); return {display: cs.display, wrap: cs.flexWrap, ox: cs.overflowX, scrollW: r.scrollWidth, clientW: r.clientWidth, h: Math.round(r.getBoundingClientRect().height), lastRight: Math.round(last.right), iw: window.innerWidth}; })(),
            mods: [...document.querySelectorAll('.mod-block')].map(b => ({id: b.dataset.mod, on: b.classList.contains('is-on'), label: b.querySelector('.mod-block-name').innerText, sub: b.querySelector('.mod-block-sub').innerText})),
            soon: [...document.querySelectorAll('.mod-soon-chip')].map(b => b.innerText.replace(/\\s+/g, ' ').trim()),
            steps: [...document.querySelectorAll('#route-list .step')].map(s => ({time: s.querySelector('.step-time').innerText, dur: s.querySelector('.step-dur').innerText, cat: s.querySelector('.step-cat').innerText, name: s.querySelector('.step-name').innerText, meta: s.querySelector('.step-meta').innerText, actions: [...s.querySelectorAll('.step-act')].map(a => a.innerText.trim())})),
            summary: document.getElementById('route-summary').innerText,
            cta: document.getElementById('save-plan-label').innerText,
            noteHidden: document.getElementById('hood-note').hidden
        })''')
        print('   ', json.dumps({k: boot[k] for k in ('chips', 'checked', 'activeStyle', 'rail', 'summary', 'cta')}, ensure_ascii=False)[:1200])
        check(boot['view'] == 'home', 'home is the first tab/view', boot['view'])
        check(boot['src'] == 'kv', 'catalog from /api/shops KV', boot['src'])
        check(boot['tabs'] == ['Home', 'Search', 'My Plan', 'Settings'], '4 tab labels EN', str(boot['tabs']))
        check(boot['tabCols'] == 4, 'tab bar is a 4-column grid')
        check(boot['hero'] and boot['hero']['avatar'] and boot['hero']['loaded'] and boot['hero']['nw'] == 320, 'hero card shows the loaded haetae avatar', json.dumps(boot['hero']))
        check(boot['hoodTiles'] == 0 and len(boot['hoodImgs']) == 0, 'no neighbourhood photo tiles / v4-hood images left', f"{boot['hoodTiles']} {boot['hoodImgs']}")
        want_ids = ['all', 'seongsu', 'hongdae', 'myeongdong', 'gangnam', 'apgujeong', 'sinsa', 'yeonnam', 'hannam', 'jamsil', 'euljiro']
        check(boot['chipIds'] == want_ids, 'region rail: All Seoul + 4 neighbourhoods + 2 focused + 4 expanding', str(boot['chipIds']))
        check(boot['chips'][0] == 'All Seoul 107' and boot['chips'][1] == 'Seongsu 24' and boot['chips'][2] == 'Hongdae 29' and boot['chips'][3] == 'Myeongdong 23' and boot['chips'][4] == 'Gangnam 31', 'region pill labels + counts for main areas', str(boot['chips'][:6]))
        check(boot['chips'][5] == 'Apgujeong · Cheongdam 12' and boot['chips'][6] == 'Sinsa · Garosu-gil 7', 'focused areas match KV stations (12 / 7)', str(boot['chips'][5:7]))
        check(boot['chips'][7] == 'Yeonnam Soon' and boot['chips'][8] == 'Hannam · Itaewon Soon' and boot['chips'][9] == 'Jamsil Soon' and boot['chips'][10] == 'Euljiro · Jongno 2', 'expanding areas (Soon or own count)', str(boot['chips'][7:]))
        check(boot['checked'] == ['seongsu'], 'Seongsu selected by default')
        r = boot['rail']
        check(r['display'] == 'flex' and r['wrap'] == 'nowrap' and r['ox'] == 'auto', 'region rail is a single-row horizontal scroller (flex / nowrap / overflow-x auto)', json.dumps(r))
        check(r['scrollW'] > r['clientW'] + 200 and r['h'] <= 54, 'rail content is wider than the screen and stays one row tall', json.dumps(r))
        check(r['lastRight'] > r['iw'], 'a chip peeks in at the right edge (scroll affordance)', json.dumps(r))
        check(boot['activeStyle'] and boot['activeStyle']['bg'] == 'rgb(43, 125, 233)' and boot['activeStyle']['color'] == 'rgb(255, 255, 255)', 'selected region pill = sky blue #2B7DE9 with white text', json.dumps(boot['activeStyle']))
        check(len(boot['mods']) == 5 and [m['id'] for m in boot['mods']] == ['color', 'headspa', 'nails', 'makeup', 'photo'], '5 treatment modules')
        check([m['id'] for m in boot['mods'] if m['on']] == ['color', 'headspa', 'nails'], 'popular three pre-switched on')
        check(boot['mods'][0]['sub'] == '75 min · 4 salons · Damppeum Personal Color Seongsu', 'module sub line: duration · count · picked salon', boot['mods'][0]['sub'])
        check(boot['mods'][1]['sub'] == '60 min · 6 salons · YOU Hair Salon Seongsu', 'head spa sub shows YOU Hair Salon Seongsu', boot['mods'][1]['sub'])
        check(len(boot['steps']) == 3 and [s['time'] for s in boot['steps']] == ['10:00', '11:30', '13:30'], 'route assembled with 3 steps at 10:00 · 11:30 · 13:30', str([s['time'] for s in boot['steps']]))
        check([s['name'] for s in boot['steps']] == ['Damppeum Personal Color Seongsu', 'YOU Hair Salon Seongsu', 'Dakyo Nail Seongsu'], 'default picks = most-reviewed salons', str([s['name'] for s in boot['steps']]))
        check(all(s['actions'] == ['Change shop'] for s in boot['steps']), 'every step has a Change shop button')
        check('4 h 30 min' in boot['summary'] and boot['cta'] == 'Save to My Plan · Copy DMs', 'route summary + CTA label', boot['summary'] + ' | ' + boot['cta'])
        check(len(boot['soon']) == 3, 'coming-soon chips shown', str(boot['soon']))
        check(boot['noteHidden'], 'no region banner on Seongsu (only expanding areas)')
        await no_overflow(page, 'home EN')
        await page.screenshot(path=f'{OUT}/v6-2-home-390.png')

        # sticky CTA above the tab bar
        pos = await page.evaluate('''() => { const c = document.getElementById('home-cta').getBoundingClientRect();
            const t = document.getElementById('tabbar').getBoundingClientRect();
            const rows = [...document.querySelectorAll('.tab span')].map(s => ({t: s.innerText, sw: s.scrollWidth, cw: s.clientWidth, lines: Math.round(s.getBoundingClientRect().height / 14)})); return {ctaBottom: Math.round(c.bottom), tabTop: Math.round(t.top), tabH: Math.round(t.height), rows}; }''')
        check(abs(pos['ctaBottom'] - pos['tabTop']) <= 2 and pos['tabH'] >= 58, 'sticky CTA sits right above the tab bar', json.dumps(pos))
        check(all(x['sw'] <= x['cw'] + 1 and x['lines'] <= 1 for x in pos['rows']), 'tab labels one line, not clipped (EN)', json.dumps(pos['rows']))

        # rail horizontal scroll reaches the last chip
        end = await page.evaluate('''() => { const r = document.getElementById('home-hoods'); r.scrollLeft = r.scrollWidth; const chips = [...r.querySelectorAll('.hood-chip')]; const last = chips[chips.length - 1].getBoundingClientRect(); return {sl: Math.round(r.scrollLeft), lastLeft: Math.round(last.left), lastRight: Math.round(last.right), iw: window.innerWidth}; }''')
        check(end['sl'] > 500 and end['lastRight'] <= end['iw'] + 1, 'rail scrolls left→right to reveal Euljiro · Jongno', json.dumps(end))
        await page.evaluate("() => { document.getElementById('home-hoods').scrollLeft = 0; }")

        # mark button toggles: Makeup on / off (no sheet)
        await page.click('.mod-block[data-mod="makeup"] [data-mod-toggle="makeup"]')
        await page.wait_for_timeout(250)
        st4 = await page.evaluate('''() => ({rows: [...document.querySelectorAll('#route-list .step')].map(s => ({t: s.querySelector('.step-time').innerText, n: s.querySelector('.step-name').innerText, c: s.querySelector('.step-cat').innerText})), sheet: !document.getElementById('cat-backdrop').hidden})''')
        check(len(st4['rows']) == 4 and st4['rows'][3]['t'] == '14:45' and st4['rows'][3]['c'] == 'Makeup' and not st4['sheet'], 'mark toggle turns Makeup on → 14:45 step (no sheet)', str(st4['rows']))
        await page.click('.mod-block[data-mod="makeup"] [data-mod-toggle="makeup"]')
        await page.wait_for_timeout(220)
        st3 = await page.evaluate("() => document.querySelectorAll('#route-list .step').length")
        check(st3 == 3, 'mark toggle turns Makeup back off → 3 steps', str(st3))
        await page.click('.mod-block[data-mod="color"] [data-mod-toggle="color"]')
        await page.wait_for_timeout(220)
        st2 = await page.evaluate("() => [...document.querySelectorAll('#route-list .step .step-cat')].map(x => x.innerText)")
        check(st2 == ['Head spa', 'Gel nails'], 'mark toggle turns Personal color off', str(st2))
        await page.click('.mod-block[data-mod="color"] [data-mod-toggle="color"]')
        await page.wait_for_timeout(220)

        # coming-soon chip → toast only
        await page.evaluate("() => { document.querySelector('.mod-soon-chip[data-soon=\"lash\"]').scrollIntoView({block: 'center', behavior: 'instant'}); }")
        await page.wait_for_timeout(400)
        await page.click('.mod-soon-chip[data-soon="lash"]')
        await page.wait_for_timeout(150)
        toast = await txt(page, '#toast')
        check(toast and ('coming soon' in toast.lower() or '준비' in toast), 'coming-soon chip gives a toast, no empty step', str(toast))
        check(await page.evaluate("() => document.querySelectorAll('#route-list .step').length") == 3, 'coming-soon chip adds no empty step')
        await page.evaluate("() => window.scrollTo(0, 0)")
        await hide_toast(page)

        # region switching — Hongdae then back
        await rail_click(page, 'hongdae')
        hd = await page.evaluate('''() => ({checked: document.querySelector('#home-hoods .hood-chip[aria-checked="true"]').dataset.homeHood,
            steps: [...document.querySelectorAll('#route-list .step .step-name')].map(n => n.innerText),
            subs: [...document.querySelectorAll('.mod-block-sub')].map(n => n.innerText)})''')
        check(hd['checked'] == 'hongdae' and hd['steps'] == ['Vivid Hue', 'LOWE Hongik Univ.', 'NAIL BOX Hongdae'], 'Hongdae → Hongdae top-reviewed salons', json.dumps(hd, ensure_ascii=False))
        check(hd['subs'][0] == '75 min · 6 salons · Vivid Hue' and hd['subs'][1] == '60 min · 5 salons · LOWE Hongik Univ.', 'module sub lines follow the region', str(hd['subs'][:2]))
        await rail_click(page, 'seongsu')
        back = await step_names(page)
        check(back == ['Damppeum Personal Color Seongsu', 'YOU Hair Salon Seongsu', 'Dakyo Nail Seongsu'], 'back to Seongsu restores its picks', str(back))

        # focused area: Apgujeong · Cheongdam (all from KV stations, no banner)
        await rail_click(page, 'apgujeong')
        ap = await page.evaluate('''() => ({steps: [...document.querySelectorAll('#route-list .step')].map(s => ({c: s.querySelector('.step-cat').innerText, n: s.querySelector('.step-name').innerText})),
            note: document.getElementById('hood-note').hidden, sub: document.querySelector('.mod-block-sub').innerText})''')
        check([s['n'] for s in ap['steps']] == ['My Shopper Gangnam', 'CELLPA by Cheongdam', 'Shinggomgom Nail'], 'Apgujeong · Cheongdam → its own 12 salons (all treatments)', str(ap['steps']))
        check(ap['note'] is True and ap['sub'] == '75 min · 1 salon · My Shopper Gangnam', 'focused area shows no banner; module sub uses its count', json.dumps(ap, ensure_ascii=False))
        await page.screenshot(path=f'{OUT}/v6-2-home-apgujeong-390.png')
        await hide_toast(page)

        # focused area missing a treatment: Sinsa · Garosu-gil → nails borrow Gangnam
        await rail_click(page, 'sinsa')
        sn = await page.evaluate('''() => ({steps: [...document.querySelectorAll('#route-list .step .step-name')].map(n => n.innerText), note: document.getElementById('hood-note').hidden,
            checked: document.querySelector('#home-hoods .hood-chip[aria-checked="true"]').dataset.homeHood})''')
        check(sn['checked'] == 'sinsa' and sn['steps'] == ['Colour Signal', 'Ahead Head Spa', 'Koho Nail Gangnam'], 'Sinsa · Garosu-gil → its salons + nearby Gangnam nails', str(sn['steps']))
        check(sn['note'] is True, 'Sinsa · Garosu-gil has no global banner (only per-sheet note for nails)')
        await hide_toast(page)

        # expanding area with 0 direct salons: Yeonnam → banner + Hongdae fill
        await rail_click(page, 'yeonnam')
        yn = await page.evaluate('''() => ({steps: [...document.querySelectorAll('#route-list .step .step-name')].map(n => n.innerText),
            note: document.getElementById('hood-note').hidden ? null : document.getElementById('hood-note').innerText.trim(),
            checked: document.querySelector('#home-hoods .hood-chip[aria-checked="true"]').dataset.homeHood})''')
        check(yn['checked'] == 'yeonnam' and yn['note'] and 'Yeonnam' in yn['note'] and 'Hongdae' in yn['note'], 'Yeonnam → expansion banner mentions Hongdae nearby', json.dumps(yn, ensure_ascii=False))
        check(yn['steps'] == ['Vivid Hue', 'LOWE Hongik Univ.', 'NAIL BOX Hongdae'], 'Yeonnam fills route with Hongdae favourites', str(yn['steps']))
        await page.evaluate("() => window.scrollTo(0, 0)")
        await page.wait_for_timeout(120)
        await hide_toast(page)
        await page.screenshot(path=f'{OUT}/v6-2-home-yeonnam-390.png')

        # expanding area with partial data: Euljiro · Jongno → 2 own + Myeongdong fill
        await rail_click(page, 'euljiro')
        ej = await page.evaluate('''() => ({steps: [...document.querySelectorAll('#route-list .step .step-name')].map(n => n.innerText),
            note: document.getElementById('hood-note').hidden ? null : document.getElementById('hood-note').innerText.trim(),
            subs: [...document.querySelectorAll('.mod-block-sub')].map(n => n.innerText)})''')
        check(ej['steps'] == ['MyColorLab', 'Lee Chul Hair Kerker Myeongdong', 'Lala Nail'], 'Euljiro · Jongno → its 2 own salons + nearby Myeongdong head spa', str(ej['steps']))
        check(ej['note'] and 'Euljiro' in ej['note'] and '2' in ej['note'] and 'Myeongdong' in ej['note'], 'Euljiro banner says 2 own salons + nearby Myeongdong', str(ej['note']))
        check(ej['subs'][0] == '75 min · 1 salon · MyColorLab' and ej['subs'][1] == '60 min · 6 salons · Lee Chul Hair Kerker Myeongdong', 'module sub lines for mixed own/nearby list', str(ej['subs'][:2]))
        await hide_toast(page)

        # All Seoul → across Seoul top-reviewed
        await rail_click(page, 'all')
        al = await page.evaluate('''() => ({steps: [...document.querySelectorAll('#route-list .step .step-name')].map(n => n.innerText), checked: document.querySelector('#home-hoods .hood-chip[aria-checked="true"]').dataset.homeHood, note: document.getElementById('hood-note').hidden})''')
        check(al['checked'] == 'all' and al['steps'] == ['Vivid Hue', 'Lee Chul Hair Kerker Myeongdong', 'Fleur Jardin Myeongdong'] and al['note'], 'All Seoul → Seoul-wide most-reviewed picks, no banner', json.dumps(al, ensure_ascii=False))
        await hide_toast(page)
        await rail_click(page, 'seongsu')
        await hide_toast(page)

        # ══ C. SALON SHEET (card body → search + review sort + pick) ═════════
        print('C. SALON SHEET — tap card body → search · sorts · pick')
        await page.click('.mod-block[data-mod="color"] .mod-block-main')
        await page.wait_for_selector('#cat-backdrop:not([hidden])')
        await page.wait_for_timeout(260)
        cs = await page.evaluate('''() => ({kicker: document.getElementById('cat-kicker').innerText, title: document.getElementById('cat-title').innerText,
            sub: document.getElementById('cat-sub').innerText,
            sorts: [...document.querySelectorAll('#cat-sorts .sort-chip')].map(c => ({t: c.innerText, p: c.getAttribute('aria-pressed')})),
            rows: [...document.querySelectorAll('#cat-list .cat-row')].map(r => ({id: r.dataset.catpick, name: r.querySelector('.cat-name').innerText, meta: r.querySelector('.cat-meta').innerText.replace(/\\s+/g, ' '), note: (r.querySelector('.cat-note-line') || {}).innerText || '', active: r.classList.contains('is-active'), badge: (r.querySelector('.cat-badge') || {}).innerText || ''})),
            note: !document.getElementById('cat-note').hidden,
            ph: document.getElementById('cat-search').placeholder})''')
        print('   ', json.dumps(cs, ensure_ascii=False)[:1200])
        check(cs['kicker'] in ('Personal colour · Seongsu', 'Personal color · Seongsu') and cs['title'] == 'Pick a salon', 'sheet header: treatment · region + "Pick a salon"', cs['kicker'] + ' / ' + cs['title'])
        check(cs['sub'] == '4 salons', 'sheet count = 4 Seongsu personal-colour salons', cs['sub'])
        check([s['t'] for s in cs['sorts']] == ['Most reviewed', 'Top rated', 'Name A–Z'] and [s['p'] for s in cs['sorts']] == ['true', 'false', 'false'], 'sort chips: Most reviewed (default pressed) · Top rated · Name A–Z', str(cs['sorts']))
        check([r['name'] for r in cs['rows']] == ['Damppeum Personal Color Seongsu', 'CCL Color Image Convergence Lab', 'ColorLover', 'In The Pink'], 'default order = most reviewed first (24 → 18 → unrated)', str([r['name'] for r in cs['rows']]))
        d0 = cs['rows'][0]
        check('★ 4.9' in d0['meta'] and '24 reviews' in d0['meta'] and 'Seongsu Exit 1' in d0['meta'], 'row meta: ★ rating · review count · station', d0['meta'])
        check(d0['note'] and len(d0['note']) > 5, 'row shows the one-line note', d0['note'])
        check(d0['active'] and d0['badge'] == 'Selected' and sum(1 for r in cs['rows'] if r['active']) == 1, 'current pick carries the Selected badge', json.dumps(d0, ensure_ascii=False))
        check(cs['ph'] == 'Search salons, stations, keywords...', 'search placeholder', cs['ph'])
        check(cs['note'] is False, 'no nearby-note on a direct region list')
        await no_overflow(page, 'salon sheet EN')
        # live search
        await page.fill('#cat-search', 'pink')
        await page.wait_for_timeout(200)
        f1 = await page.evaluate("() => ({n: document.querySelectorAll('#cat-list .cat-row').length, names: [...document.querySelectorAll('#cat-list .cat-name')].map(x => x.innerText), sub: document.getElementById('cat-sub').innerText, clear: !document.getElementById('cat-search-clear').hidden})")
        check(f1['n'] == 1 and f1['names'] == ['In The Pink'] and f1['sub'] == '1 salon' and f1['clear'], 'live search narrows the list ("pink" → In The Pink)', json.dumps(f1, ensure_ascii=False))
        await page.fill('#cat-search', 'zzzz')
        await page.wait_for_timeout(200)
        emp = await page.evaluate("() => ({rows: document.querySelectorAll('#cat-list .cat-row').length, empty: !document.getElementById('cat-empty').hidden})")
        check(emp['rows'] == 0 and emp['empty'], 'no-match empty state in sheet', json.dumps(emp))
        await page.click('#cat-search-clear')
        await page.wait_for_timeout(180)
        check(await page.evaluate("() => document.querySelectorAll('#cat-list .cat-row').length") == 4, 'clear search restores the 4 rows')
        await page.click('#cat-close')
        await page.wait_for_timeout(220)
        check(await page.evaluate("() => document.getElementById('cat-backdrop').hidden"), 'close button closes the salon sheet')

        # Headspa sheet default: YOU Hair Salon Seongsu 5.0 / 1,380 first
        await page.click('.mod-block[data-mod="headspa"] .mod-block-main')
        await page.wait_for_selector('#cat-backdrop:not([hidden])')
        await page.wait_for_timeout(240)
        hs = await page.evaluate('''() => ({kicker: document.getElementById('cat-kicker').innerText, sub: document.getElementById('cat-sub').innerText,
            rows: [...document.querySelectorAll('#cat-list .cat-row')].map(r => ({name: r.querySelector('.cat-name').innerText, meta: r.querySelector('.cat-meta').innerText.replace(/\\s+/g, ' '), active: r.classList.contains('is-active')}))})''')
        print('   headspa first:', json.dumps(hs['rows'][0], ensure_ascii=False))
        check(hs['kicker'] == 'Head spa · Seongsu' and hs['sub'] == '6 salons', 'head spa sheet: 6 Seongsu salons', hs['kicker'] + ' ' + hs['sub'])
        check(hs['rows'][0]['name'] == 'YOU Hair Salon Seongsu' and '★ 5.0' in hs['rows'][0]['meta'] and '1,380 reviews' in hs['rows'][0]['meta'] and hs['rows'][0]['active'], 'reviews sort puts ★ 5.0 (1,380) YOU Hair Salon Seongsu first & Selected', json.dumps(hs['rows'][0], ensure_ascii=False))
        nums = [int(r['meta'].split(' reviews')[0].split('·')[-1].replace(',', '').strip()) for r in hs['rows'] if 'reviews' in r['meta']]
        check(nums == sorted(nums, reverse=True) and len(nums) == 3, 'review counts descend: 1,380 → 327 → 268', str(nums))
        # Top rated sort
        await page.click('#cat-sorts .sort-chip[data-catsort="rating"]')
        await page.wait_for_timeout(180)
        rated = await page.evaluate("() => ({p: [...document.querySelectorAll('#cat-sorts .sort-chip')].map(c => c.getAttribute('aria-pressed')), order: [...document.querySelectorAll('#cat-list .cat-row .cat-name')].map(x => x.innerText), metas: [...document.querySelectorAll('#cat-list .cat-meta')].map(m => m.innerText.replace(/\\s+/g, ' '))})")
        check(rated['p'] == ['false', 'true', 'false'] and rated['order'][0] == 'YOU Hair Salon Seongsu' and rated['order'][-1] == 'Parkjun Beauty Lab Seongsu', 'Top rated sorts by ★ (rated first, unrated last)', json.dumps(rated['order'], ensure_ascii=False))
        # Name A–Z
        await page.click('#cat-sorts .sort-chip[data-catsort="name"]')
        await page.wait_for_timeout(180)
        az = await page.evaluate("() => [...document.querySelectorAll('#cat-list .cat-row .cat-name')].map(x => x.innerText)")
        check(az == sorted(az, key=lambda x: x.lower()) and az[0] == 'ARGYOL Seongsu', 'Name A–Z sorts alphabetically', str(az))
        # pick another salon from the sheet
        await page.click('#cat-list .cat-row[data-catpick="argyol-seongsu"]')
        await page.wait_for_timeout(320)
        pk = await page.evaluate('''() => ({hidden: document.getElementById('cat-backdrop').hidden, step: document.querySelector('#route-list .step[data-step="headspa"] .step-name').innerText,
            sub: document.querySelector('.mod-block[data-mod="headspa"] .mod-block-sub').innerText, toast: document.getElementById('toast').innerText, on: document.querySelector('.mod-block[data-mod="headspa"]').classList.contains('is-on')})''')
        check(pk['hidden'] and pk['step'] == 'ARGYOL Seongsu' and 'ARGYOL Seongsu' in pk['sub'], 'picking a row updates the step + card sub line, closes the sheet', json.dumps(pk, ensure_ascii=False))
        check('Route updated' in pk['toast'] and 'ARGYOL Seongsu' in pk['toast'], 'toast confirms the new pick', pk['toast'])
        await hide_toast(page)

        # turn a module off, then pick a salon for it → auto ON + toast
        await page.click('.mod-block[data-mod="color"] [data-mod-toggle="color"]')
        await page.wait_for_timeout(220)
        check(await page.evaluate("() => !document.querySelector('.mod-block[data-mod=\"color\"]').classList.contains('is-on') && document.querySelectorAll('#route-list .step').length === 2"), 'Personal color switched off → 2 steps')
        await page.click('.mod-block[data-mod="color"] .mod-block-main')
        await page.wait_for_selector('#cat-backdrop:not([hidden])')
        await page.wait_for_timeout(240)
        await page.click('#cat-list .cat-row[data-catpick="damppeum-seongsu"]')
        await page.wait_for_timeout(320)
        au = await page.evaluate('''() => ({steps: [...document.querySelectorAll('#route-list .step')].map(s => s.querySelector('.step-name').innerText),
            on: document.querySelector('.mod-block[data-mod="color"]').classList.contains('is-on'), toast: document.getElementById('toast').innerText,
            mark: document.querySelector('.mod-block[data-mod="color"] [data-mod-toggle]').getAttribute('aria-checked')})''')
        check(au['on'] and au['mark'] == 'true' and len(au['steps']) == 3 and au['steps'][0] == 'Damppeum Personal Color Seongsu', 'picking a salon for an off module switches it ON and re-adds the 10:00 step', json.dumps(au, ensure_ascii=False))
        check(('Personal colour on' in au['toast'] or 'Personal color on' in au['toast']) and '10:00' in au['toast'], 'auto-ON toast names the treatment and time', au['toast'])
        await hide_toast(page)

        # Apgujeong nails sheet: review vs rating order differs (Shinggomgom 4.7/15 vs Dakyo 4.9/12)
        await rail_click(page, 'apgujeong')
        await hide_toast(page)
        await page.click('.mod-block[data-mod="nails"] .mod-block-main')
        await page.wait_for_selector('#cat-backdrop:not([hidden])')
        await page.wait_for_timeout(240)
        an0 = await page.evaluate("() => [...document.querySelectorAll('#cat-list .cat-row .cat-name')].map(x => x.innerText)")
        check(an0 == ['Shinggomgom Nail', 'Dakyo Nail Apgujeong', 'UNISTELLA'], 'Apgujeong nails default (Most reviewed): Shinggomgom (15) → Dakyo (12) → UNISTELLA', str(an0))
        await page.click('#cat-sorts .sort-chip[data-catsort="rating"]')
        await page.wait_for_timeout(180)
        an1 = await page.evaluate("() => [...document.querySelectorAll('#cat-list .cat-row .cat-name')].map(x => x.innerText)")
        check(an1 == ['Dakyo Nail Apgujeong', 'Shinggomgom Nail', 'UNISTELLA'], 'Top rated flips it: Dakyo 4.9 before Shinggomgom 4.7', str(an1))
        # Korean search inside the sheet
        await page.fill('#cat-search', '다교')
        await page.wait_for_timeout(200)
        an2 = await page.evaluate("() => [...document.querySelectorAll('#cat-list .cat-row .cat-name')].map(x => x.innerText)")
        check(an2 == ['Dakyo Nail Apgujeong'], 'Korean keyword narrows the sheet ("다교" → Dakyo Nail Apgujeong)', str(an2))
        await page.click('#cat-search-clear')
        await page.wait_for_timeout(150)
        await page.keyboard.press('Escape')
        await page.wait_for_timeout(220)
        check(await page.evaluate("() => document.getElementById('cat-backdrop').hidden"), 'Escape closes the salon sheet')
        await rail_click(page, 'seongsu')
        await hide_toast(page)

        # Sinsa nails sheet: nearby note + Gangnam salons
        await rail_click(page, 'sinsa')
        await hide_toast(page)
        await page.click('.mod-block[data-mod="nails"] .mod-block-main')
        await page.wait_for_selector('#cat-backdrop:not([hidden])')
        await page.wait_for_timeout(240)
        sn2 = await page.evaluate('''() => ({kicker: document.getElementById('cat-kicker').innerText, note: document.getElementById('cat-note').hidden ? null : document.getElementById('cat-note').innerText,
            rows: [...document.querySelectorAll('#cat-list .cat-name')].map(x => x.innerText), active: document.querySelector('#cat-list .cat-row.is-active .cat-name').innerText})''')
        check(sn2['note'] and 'Sinsa' in sn2['note'] and 'Gangnam' in sn2['note'], 'Sinsa nails sheet explains it borrowed nearby Gangnam salons', str(sn2['note']))
        check(sn2['rows'] == ['Koho Nail Gangnam', 'Shinggomgom Nail', 'Dakyo Nail Apgujeong', 'UNISTELLA', 'Krasny Nail'] and sn2['active'] == 'Koho Nail Gangnam', 'Sinsa nails rows = Gangnam list, Koho Nail Selected', str(sn2['rows']))
        await page.click('#cat-close')
        await page.wait_for_timeout(200)
        await rail_click(page, 'seongsu')
        await hide_toast(page)

        # restore default head spa pick (YOU) for the My Plan test
        await page.click('.mod-block[data-mod="headspa"] .mod-block-main')
        await page.wait_for_selector('#cat-backdrop:not([hidden])')
        await page.wait_for_timeout(220)
        await page.click('#cat-list .cat-row[data-catpick="you-hair-seongsu"]')
        await page.wait_for_timeout(300)
        await hide_toast(page)
        check((await step_names(page)) == ['Damppeum Personal Color Seongsu', 'YOU Hair Salon Seongsu', 'Dakyo Nail Seongsu'], 'back to default Seongsu 3-stop route')

        # Change-shop picker from a step (same neighbourhood)
        await page.click('#route-list .step[data-step="nails"] [data-change="nails"]')
        await page.wait_for_selector('#pick-backdrop:not([hidden])')
        await page.wait_for_timeout(220)
        pk2 = await page.evaluate('''() => ({title: document.getElementById('pick-title').innerText, sub: document.getElementById('pick-sub').innerText,
            group: document.querySelector('#pick-list .pick-group').innerText.replace(/\\s+/g, ' '), rows: [...document.querySelectorAll('#pick-list .pick-row')].map(r => ({id: r.dataset.pick, name: r.querySelector('.pick-name').innerText, active: r.classList.contains('is-active')}))})''')
        check(len(pk2['rows']) == 5 and sum(1 for r in pk2['rows'] if r['active']) == 1 and 'Seongsu' in pk2['group'], 'Change shop picker lists the 5 Seongsu nail salons', json.dumps(pk2, ensure_ascii=False)[:300])
        await page.click('#pick-close')
        await page.wait_for_timeout(200)

        # ══ D. SAVE → MY PLAN ═══════════════════════════════════════════════
        print('D. SAVE → MY PLAN')
        await page.click('#save-plan')
        await page.wait_for_timeout(400)
        plan = await page.evaluate('''() => ({view: document.body.getAttribute('data-view'), hidden: document.getElementById('view-plan').hidden,
            kicker: document.getElementById('plan-kicker').innerText, range: document.getElementById('plan-range').innerText,
            avatar: (() => { const a = document.querySelector('#view-plan .page-avatar'); return !!a && a.complete && a.naturalWidth > 0; })(),
            steps: [...document.querySelectorAll('#plan-list .step')].map(s => ({t: s.querySelector('.step-time').innerText, n: s.querySelector('.step-name').innerText, acts: [...s.querySelectorAll('.step-act')].map(a => a.innerText.trim())})),
            ctaLabel: document.getElementById('copy-all-label').innerText, empty: document.getElementById('plan-empty').hidden,
            toast: document.getElementById('toast').innerText, tabActive: document.querySelector('.tab.is-active').dataset.tab})''')
        print('   ', json.dumps(plan, ensure_ascii=False)[:700])
        check(plan['view'] == 'plan' and not plan['hidden'] and plan['tabActive'] == 'plan', 'CTA saves and moves to My Plan tab')
        check(plan['kicker'] == 'Seongsu · 3 stops' and '3 stops · 10:00 – 14:30' in plan['range'] and plan['avatar'], 'plan head: avatar + kicker + range', plan['kicker'] + ' | ' + plan['range'])
        check(len(plan['steps']) == 3 and plan['empty'], 'My Plan lists the 3 saved steps')
        check(plan['steps'][0]['acts'] == ['Change shop', 'Copy DM', 'Remove'], 'plan step actions: Change shop · Copy DM · Remove')
        check('Copy all 3 Korean DMs' == plan['ctaLabel'], 'copy-all label')
        check('Saved to My Plan' in plan['toast'], 'saved toast shown', plan['toast'])
        await hide_toast(page)
        await no_overflow(page, 'plan EN')
        await page.screenshot(path=f'{OUT}/v6-2-plan-390.png')

        await tab(page, 'home')
        check(await txt(page, '#save-plan-label') == 'Update My Plan · Copy DMs', 'home CTA becomes Update after save')
        await tab(page, 'plan')
        await page.click('#copy-all')
        await page.wait_for_timeout(350)
        clip = await page.evaluate("() => navigator.clipboard.readText()")
        check('1. ' in clip and '2. ' in clip and '3. ' in clip and ('안녕하세요' in clip or '문의' in clip), 'copy all puts 3 numbered Korean DMs on the clipboard', clip[:90])
        await hide_toast(page)
        await page.click('#plan-list .step[data-step="headspa"] [data-dm="headspa"]')
        await page.wait_for_timeout(300)
        clip1 = await page.evaluate("() => navigator.clipboard.readText()")
        check(clip1 and '1. ' not in clip1 and len(clip1) > 30, 'per-shop DM copy copies only that shop', clip1[:60])
        await hide_toast(page)
        await page.click('#plan-list .step[data-step="nails"] [data-remove="nails"]')
        await page.wait_for_timeout(320)
        check(await page.evaluate("() => document.querySelectorAll('#plan-list .step').length") == 2, 'Remove takes the step out of My Plan')
        await hide_toast(page)
        await tab(page, 'home')
        await page.click('.mod-block[data-mod="nails"] [data-mod-toggle="nails"]')
        await page.wait_for_timeout(250)
        await hide_toast(page)
        await page.click('#save-plan')
        await page.wait_for_timeout(350)
        check(await page.evaluate("() => document.querySelectorAll('#plan-list .step').length") == 3, 're-switching Nails and updating restores 3 steps')
        t2 = await txt(page, '#toast')
        check('updated' in (t2 or '').lower(), 'update toast on second save', str(t2))
        await hide_toast(page)
        # taxi card
        await page.click('#open-taxi')
        await page.wait_for_selector('#taxi-backdrop:not([hidden])')
        await page.wait_for_timeout(250)
        taxi = await page.evaluate('''() => ({title: document.getElementById('taxi-title').innerText, chips: [...document.querySelectorAll('#taxi-stops .stop-chip')].map(c => c.innerText.trim()),
            name: (document.querySelector('#taxi-card .taxi-name') || {}).innerText, station: (document.querySelector('#taxi-card .taxi-station') || {}).innerText})''')
        check(taxi['name'] and taxi['station'] and len(taxi['chips']) == 3, 'taxi sheet shows Korean salon name + station, 3 chips', json.dumps(taxi, ensure_ascii=False))
        await page.screenshot(path=f'{OUT}/v6-2-plan-taxi-390.png')
        await page.click('#taxi-close')
        await page.wait_for_timeout(200)

        # ══ E. SEARCH ═══════════════════════════════════════════════════════
        print('E. SEARCH — 107 KV salons · region chips · PDP · + Add')
        await tab(page, 'search')
        await page.wait_for_timeout(250)
        s0 = await page.evaluate('''() => ({title: document.getElementById('search-title').innerText, sub: document.getElementById('search-sub').innerText,
            count: document.getElementById('search-count').innerText, rows: document.querySelectorAll('#search-list .sx-row').length,
            hoods: [...document.querySelectorAll('#search-hoods .cat-chip')].map(c => c.innerText), cats: [...document.querySelectorAll('#search-cats .cat-chip')].map(c => c.innerText),
            listCard: (() => { const cs = getComputedStyle(document.getElementById('search-list')); return {bg: cs.backgroundColor, radius: cs.borderRadius, shadow: cs.boxShadow !== 'none'}; })()})''')
        print('   ', json.dumps(s0, ensure_ascii=False)[:500])
        check(s0['rows'] == 107 and '107' in s0['count'], 'all 107 salons listed from KV', s0['count'])
        check(s0['hoods'] == ['All Seoul', 'Seongsu', 'Hongdae', 'Myeongdong', 'Gangnam', 'Apgujeong · Cheongdam', 'Sinsa · Garosu-gil'], 'search region chips incl. focused areas', str(s0['hoods']))
        check(s0['cats'] == ['All', 'Personal color', 'Head spa', 'Nails', 'Makeup', 'Photo'], 'category chips', str(s0['cats']))
        check(s0['listCard']['bg'] == 'rgb(255, 255, 255)' and s0['listCard']['radius'] == '18px' and s0['listCard']['shadow'], 'search list sits on a white 18px card with sky shadow', json.dumps(s0['listCard']))
        await no_overflow(page, 'search EN')
        await page.screenshot(path=f'{OUT}/v6-2-search-390.png')
        await page.click('#search-hoods .cat-chip[data-sxhood="apgujeong"]')
        await page.wait_for_timeout(250)
        ap_s = await page.evaluate("() => ({count: document.getElementById('search-count').innerText, rows: document.querySelectorAll('#search-list .sx-row').length})")
        check(ap_s['rows'] == 12, 'Apgujeong · Cheongdam chip → 12 salons', json.dumps(ap_s))
        await page.click('#search-hoods .cat-chip[data-sxhood="sinsa"]')
        await page.wait_for_timeout(250)
        sn_s = await page.evaluate("() => ({count: document.getElementById('search-count').innerText, rows: document.querySelectorAll('#search-list .sx-row').length})")
        check(sn_s['rows'] == 7, 'Sinsa · Garosu-gil chip → 7 salons', json.dumps(sn_s))
        await page.click('#search-hoods .cat-chip[data-sxhood="gangnam"]')
        await page.wait_for_timeout(250)
        gn = await page.evaluate('''() => ({count: document.getElementById('search-count').innerText, rows: document.querySelectorAll('#search-list .sx-row').length,
            metas: [...document.querySelectorAll('#search-list .sx-meta')].slice(0, 3).map(m => m.innerText)})''')
        check(gn['rows'] == 31 and 'Gangnam' not in gn['metas'][0], 'Gangnam chip → 31 salons, hood omitted from meta', json.dumps(gn, ensure_ascii=False))
        await page.click('#search-hoods .cat-chip[data-sxhood="all"]')
        await page.wait_for_timeout(220)
        await page.click('#search-cats .cat-chip[data-sxcat="headspa"]')
        await page.wait_for_timeout(220)
        hs_n = await page.evaluate("() => document.querySelectorAll('#search-list .sx-row').length")
        check(hs_n == 25, 'Head spa chip → 25 salons', str(hs_n))
        await page.click('#search-cats .cat-chip[data-sxcat="all"]')
        await page.wait_for_timeout(180)
        await page.fill('#search-input', 'seongsu')
        await page.wait_for_timeout(450)
        check(await page.evaluate("() => document.querySelectorAll('#search-list .sx-row').length") == 24, 'typing "seongsu" → 24 salons')
        await page.fill('#search-input', 'you hair')
        await page.wait_for_timeout(450)
        gq = await page.evaluate("() => ({n: document.querySelectorAll('#search-list .sx-row').length, name: (document.querySelector('#search-list .sx-name') || {}).innerText})")
        check(gq['n'] == 1 and gq['name'] == 'YOU Hair Salon Seongsu', 'typing "you hair" finds YOU Hair Salon Seongsu', json.dumps(gq, ensure_ascii=False))
        await page.fill('#search-input', 'zzzz')
        await page.wait_for_timeout(450)
        emp = await page.evaluate("() => ({empty: !document.getElementById('search-empty').hidden, rows: document.querySelectorAll('#search-list .sx-row').length})")
        check(emp['empty'] and emp['rows'] == 0, 'no-match empty state', json.dumps(emp))
        await page.click('#search-reset')
        await page.wait_for_timeout(300)
        check(await page.evaluate("() => document.querySelectorAll('#search-list .sx-row').length") == 107, 'reset shows all 107 again')
        # filter sheet
        await page.click('#search-filter')
        await page.wait_for_selector('#opt-backdrop:not([hidden])')
        await page.wait_for_timeout(200)
        await page.click('#opt-flags .opt-chip[data-flag="en"]')
        await page.wait_for_timeout(180)
        await page.click('#opt-sort .opt-chip[data-sort="az"]')
        await page.wait_for_timeout(180)
        await page.click('#opt-apply')
        await page.wait_for_timeout(300)
        f = await page.evaluate('''() => ({n: document.querySelectorAll('#search-list .sx-row').length, label: document.getElementById('search-filter-label').innerText,
            names: [...document.querySelectorAll('#search-list .sx-name')].slice(0, 6).map(x => x.innerText)})''')
        check(f['label'] == 'Filter · 2' and f['names'] == sorted(f['names'], key=str.lower) and f['n'] < 107, 'filter button shows active count, A–Z + English OK applied', json.dumps(f, ensure_ascii=False)[:200])
        await page.click('#search-filter')
        await page.wait_for_timeout(200)
        await page.click('#opt-flags .opt-chip[data-flag="en"]')
        await page.click('#opt-sort .opt-chip[data-sort="recommended"]')
        await page.click('#opt-apply')
        await page.wait_for_timeout(250)
        # PDP + add
        await page.click('#search-list .sx-row:nth-child(2) .sx-row-main')
        await page.wait_for_selector('#pdp-backdrop:not([hidden])')
        await page.wait_for_timeout(250)
        pdp = await page.evaluate('''() => { const b = document.getElementById('pdp-body'); return {
            name: b.querySelector('.pdp-name').innerText, note: b.querySelector('.pdp-note').innerText,
            facts: [...b.querySelectorAll('.pdp-fact')].map(f => f.innerText.replace(/\\s*\\n+\\s*/g, ': ')),
            links: [...b.querySelectorAll('.pdp-links a')].map(a => ({t: a.innerText, href: a.getAttribute('href')})),
            cta: [...b.querySelectorAll('.pdp-cta-row button')].map(x => x.innerText.trim()), dm: b.querySelector('.dm-text').innerText.slice(0, 30) }; }''')
        check(pdp['name'] and pdp['note'] and pdp['dm'], 'PDP shows name, intro note and Korean DM')
        check(any('Price' in x for x in pdp['facts']) and any('Booking' in x for x in pdp['facts']) and any('Location' in x for x in pdp['facts']), 'PDP facts: Price · Booking · Location')
        check(any(l['t'] == 'Instagram' and l['href'].startswith('https://ig.me/m/') for l in pdp['links']) or any('Book' in l['t'] for l in pdp['links']), 'PDP links: Book / Instagram / Map')
        check('+ Add to My Plan' in pdp['cta'], 'PDP primary CTA "+ Add to My Plan"')
        await page.click('#pdp-body .pdp-cta[data-action="add-plan"]')
        await page.wait_for_timeout(400)
        after_add = await page.evaluate("() => ({toast: document.getElementById('toast').innerText, inplan: !!document.querySelector('#pdp-body .pdp-inplan')})")
        check(after_add['inplan'], '+ Add switches the PDP to "In My Plan"', json.dumps(after_add, ensure_ascii=False))
        await hide_toast(page)
        await page.click('#pdp-close')
        await page.wait_for_timeout(250)
        rowadd = await page.evaluate("() => document.querySelectorAll('#search-list .sx-add.is-in').length")
        check(rowadd >= 1, 'search row shows ✓ In plan after adding', str(rowadd))
        await tab(page, 'plan')
        pl2 = await page.evaluate('''() => ({n: document.querySelectorAll('#plan-list .step').length, names: [...document.querySelectorAll('#plan-list .step-name')].map(x => x.innerText)})''')
        check(pl2['n'] == 4 and pdp['name'] in pl2['names'], 'added salon appears in My Plan (4 steps)', json.dumps(pl2, ensure_ascii=False)[:200])
        cat_added = await page.evaluate("(n) => { const li=[...document.querySelectorAll('#plan-list .step')].find(s => s.querySelector('.step-name').innerText === n); return li ? li.dataset.step : null; }", pdp['name'])
        await page.click(f'#plan-list .step[data-step="{cat_added}"] [data-remove="{cat_added}"]')
        await page.wait_for_timeout(280)
        check(await page.evaluate("() => document.querySelectorAll('#plan-list .step').length") == 3, 'removing the added salon returns My Plan to 3 steps')
        await hide_toast(page)

        # ══ F. SETTINGS + LANGUAGES ═════════════════════════════════════════
        print('F. SETTINGS + LANGUAGES (EN · 한국어 · 中文 · 日本語)')
        await tab(page, 'settings')
        await page.wait_for_timeout(250)
        set0 = await page.evaluate('''() => ({langs: [...document.querySelectorAll('#set-langs .set-lang')].map(b => b.querySelector('.set-row-title').innerText),
            avatar: (() => { const a = document.querySelector('#view-settings .page-avatar'); return !!a && a.complete && a.naturalWidth > 0; })(),
            guide: (() => { const a = document.querySelector('#view-settings a.set-row'); return {href: a.getAttribute('href'), target: a.getAttribute('target')}; })(),
            rows: [...document.querySelectorAll('#view-settings .set-row')].map(r => r.innerText.replace(/\\s*\\n+\\s*/g, ' | ').trim()),
            replay: !!document.querySelector('#replay-splash'),
            cards: [...document.querySelectorAll('#view-settings .set-card')].map(c => ({bg: getComputedStyle(c).backgroundColor, r: getComputedStyle(c).borderRadius, sh: getComputedStyle(c).boxShadow !== 'none'}))})''')
        check(set0['langs'] == ['English', '한국어', '中文', '日本語'] and set0['avatar'], '4 language options + settings avatar', json.dumps(set0, ensure_ascii=False)[:300])
        check(set0['guide']['href'] == 'https://glowdayseoul.pages.dev/guides/' and set0['guide']['target'] == '_blank', 'Guides link opens /guides/')
        check(not set0['replay'] and not any('splash' in r.lower() or 'intro' in r.lower() for r in set0['rows']) and any('Service info' in r for r in set0['rows']) and any('Data & sources' in r for r in set0['rows']), 'Settings has no splash-replay row (Service info · Data & sources only)', json.dumps(set0['rows'], ensure_ascii=False)[:300])
        check(all(c['bg'] == 'rgb(255, 255, 255)' and c['r'] == '18px' and c['sh'] for c in set0['cards']), 'settings cards: white · 18px radius · sky shadow', json.dumps(set0['cards'][:1]))
        await no_overflow(page, 'settings EN')
        await page.screenshot(path=f'{OUT}/v6-2-settings-390.png')
        # info sheets
        await page.click('#view-settings [data-info="about"]')
        await page.wait_for_selector('#info-backdrop:not([hidden])')
        await page.wait_for_timeout(220)
        it = await txt(page, '#info-body')
        check(it and 'Glow Day Seoul is a free planner' in it, 'Service info sheet opens')
        await page.click('#info-close')
        await page.wait_for_timeout(200)
        await page.click('#view-settings [data-info="data"]')
        await page.wait_for_selector('#info-backdrop:not([hidden])')
        await page.wait_for_timeout(220)
        dt = await txt(page, '#info-body')
        check(dt and '107 salons' in dt and '59 / 107' in dt and 'Apgujeong · Cheongdam' in dt and 'Sinsa · Garosu-gil' in dt, 'Data & sources sheet: 107 salons, 59 / 107 rated + focused areas', str(dt)[:160])
        await page.click('#info-close')
        await page.wait_for_timeout(200)

        # Settings → 한국어
        await page.click('#set-langs .set-lang[data-lang="ko"]')
        await page.wait_for_timeout(420)
        ko = await page.evaluate('''() => ({lang: window.__GDS_LANG__, htmlLang: document.documentElement.lang, head: document.getElementById('lang-current').innerText,
            tabs: [...document.querySelectorAll('.tab span')].map(x => x.innerText), title: document.getElementById('settings-title').innerText,
            checked: [...document.querySelectorAll('#set-langs .set-lang[aria-checked="true"]')].map(b => b.dataset.lang), url: location.search,
            tabOverflow: [...document.querySelectorAll('.tab span')].map(s => ({t: s.innerText, sw: s.scrollWidth, cw: s.clientWidth}))})''')
        check(ko['lang'] == 'ko' and ko['head'] == '한국어' and ko['htmlLang'] == 'ko' and ko['checked'] == ['ko'] and 'lang=ko' in ko['url'], 'Settings → 한국어 syncs header pill, <html lang>, URL', json.dumps(ko, ensure_ascii=False)[:200])
        check(ko['tabs'] == ['홈', '검색', '일정', '설정'] and all(s['sw'] <= s['cw'] + 1 for s in ko['tabOverflow']), 'KO tab labels fit on one line')
        await no_overflow(page, 'settings KO')
        await page.screenshot(path=f'{OUT}/v6-2-settings-ko-390.png')

        await tab(page, 'home')
        await page.wait_for_timeout(350)
        await hide_toast(page)
        await no_overflow(page, 'home KO')
        await page.evaluate("() => window.scrollTo(0, 0)")
        await page.wait_for_timeout(120)
        await page.screenshot(path=f'{OUT}/v6-2-home-ko-390.png')
        kho = await page.evaluate('''() => ({cta: document.getElementById('save-plan-label').innerText, sum: document.getElementById('route-summary').innerText,
            mods: [...document.querySelectorAll('.mod-block-name')].map(x => x.innerText), subs: [...document.querySelectorAll('.mod-block-sub')].map(x => x.innerText),
            chips: [...document.querySelectorAll('#home-hoods .hood-chip')].map(b => b.innerText.replace(/\\s+/g, ' ').trim()),
            rail: (() => { const r = document.getElementById('home-hoods'); return {wrap: getComputedStyle(r).flexWrap, sw: r.scrollWidth, cw: r.clientWidth}; })(),
            stepcat: document.querySelector('#route-list .step-cat').innerText, soon: [...document.querySelectorAll('.mod-soon-chip')].map(x => x.innerText.replace(/\\s+/g, ' ').trim()),
            kicker: document.querySelector('.home-kicker').innerText, title: document.querySelector('.home-title').innerText, hints: [...document.querySelectorAll('.mod-hint')].map(x => x.innerText)})''')
        print('   home ko', json.dumps({k: kho[k] for k in ('chips', 'mods', 'subs', 'cta', 'kicker')}, ensure_ascii=False)[:700])
        check(kho['cta'] == '내 일정 업데이트 · DM 복사', 'KO CTA label', kho['cta'])
        check(kho['mods'] == ['퍼스널컬러', '헤드스파', '네일', '메이크업', '프로필 사진'], 'KO module labels', str(kho['mods']))
        check(kho['chips'] == ['서울 전체 107', '성수 24', '홍대 29', '명동 23', '강남 31', '압구정·청담 12', '신사·가로수길 7', '연남 준비 중', '한남·이태원 준비 중', '잠실 준비 중', '을지로·종로 2'], 'KO region pill labels', str(kho['chips']))
        check(kho['subs'][0] == '75분 · 살롱 4곳 · 담쁨퍼스널컬러 성수점' and kho['subs'][1] == '60분 · 살롱 6곳 · 와이오유 성수', 'KO module sub: 75분 · 살롱 4곳 · 담쁨퍼스널컬러 성수점', str(kho['subs'][:2]))
        check(kho['rail']['wrap'] == 'nowrap' and kho['rail']['sw'] > kho['rail']['cw'], 'KO rail still a single-row horizontal scroller')
        check(len(kho['hints']) >= 2 and '시술' in kho['hints'][1] and '샵' in kho['hints'][1], 'KO hint explains tap to pick a salon', str(kho['hints']))

        # KO salon sheet (head spa) → v6-2-cat-sheet-ko-390.png
        await page.evaluate("() => document.querySelector('.mod-block[data-mod=\"headspa\"]').scrollIntoView({block: 'center'})")
        await page.wait_for_timeout(180)
        await page.click('.mod-block[data-mod="headspa"] .mod-block-main')
        await page.wait_for_selector('#cat-backdrop:not([hidden])')
        await page.wait_for_timeout(300)
        kcs = await page.evaluate('''() => ({kicker: document.getElementById('cat-kicker').innerText, title: document.getElementById('cat-title').innerText, sub: document.getElementById('cat-sub').innerText,
            sorts: [...document.querySelectorAll('#cat-sorts .sort-chip')].map(c => c.innerText + (c.getAttribute('aria-pressed') === 'true' ? '*' : '')),
            rows: [...document.querySelectorAll('#cat-list .cat-row')].slice(0, 3).map(r => ({name: r.querySelector('.cat-name').innerText, meta: r.querySelector('.cat-meta').innerText.replace(/\\s+/g, ' '), badge: (r.querySelector('.cat-badge') || {}).innerText || ''})),
            ph: document.getElementById('cat-search').placeholder, close: document.getElementById('cat-close').getAttribute('aria-label')})''')
        print('   KO sheet', json.dumps(kcs, ensure_ascii=False)[:600])
        check(kcs['kicker'] == '헤드스파 · 성수' and kcs['title'] == '샵 고르기' and kcs['sub'] == '살롱 6곳', 'KO salon sheet header (헤드스파 · 성수 / 샵 고르기 / 살롱 6곳)', kcs['kicker'] + ' | ' + kcs['title'] + ' | ' + kcs['sub'])
        check(kcs['sorts'] == ['리뷰 많은 순*', '평점 순', '이름 순'], 'KO sort chips: 리뷰 많은 순(기본) · 평점 순 · 이름 순', str(kcs['sorts']))
        check(kcs['rows'][0]['name'] == '와이오유 성수' and '★ 5.0' in kcs['rows'][0]['meta'] and '리뷰 1,380' in kcs['rows'][0]['meta'] and kcs['rows'][0]['badge'] == '선택됨', 'KO first row: 와이오유 성수 ★ 5.0 · 리뷰 1,380 · 선택됨', json.dumps(kcs['rows'][0], ensure_ascii=False))
        check(kcs['ph'] == '샵 이름, 역, 키워드 검색...' and kcs['close'] == '샵 목록 닫기', 'KO search placeholder + close label', kcs['ph'] + ' | ' + kcs['close'])
        await no_overflow(page, 'salon sheet KO')
        await page.screenshot(path=f'{OUT}/v6-2-cat-sheet-ko-390.png')
        await page.click('#cat-close')
        await page.wait_for_timeout(220)

        # KO search + plan screenshots
        await tab(page, 'search')
        await page.wait_for_timeout(350)
        await no_overflow(page, 'search KO')
        await page.screenshot(path=f'{OUT}/v6-2-search-ko-390.png')
        ks = await page.evaluate("() => ({chips: [...document.querySelectorAll('#search-hoods .cat-chip')].map(c => c.innerText), count: document.getElementById('search-count').innerText})")
        check(ks['chips'] == ['서울 전체', '성수', '홍대', '명동', '강남', '압구정·청담', '신사·가로수길'] and ks['count'] == '살롱 107곳', 'KO search chips + count', json.dumps(ks, ensure_ascii=False))
        await tab(page, 'plan')
        await page.wait_for_timeout(350)
        await no_overflow(page, 'plan KO')
        await page.screenshot(path=f'{OUT}/v6-2-plan-ko-390.png')
        kp = await page.evaluate("() => ({kicker: document.getElementById('plan-kicker').innerText, title: document.getElementById('plan-title').innerText, cta: document.getElementById('copy-all-label').innerText})")
        check(kp['kicker'] == '성수 · 3곳' and kp['title'] == '일정' and kp['cta'] == '한국어 예약 DM 3개 모두 복사', 'KO plan head: 성수 · 3곳 / 일정 / 한국어 예약 DM 3개 모두 복사', json.dumps(kp, ensure_ascii=False))

        # header pill → 中文
        await page.click('#lang-btn')
        await page.wait_for_selector('#lang-menu:not([hidden])')
        await page.click('.lang-opt[data-lang="zh"]')
        await page.wait_for_timeout(420)
        zh = await page.evaluate('''() => ({lang: window.__GDS_LANG__, head: document.getElementById('lang-current').innerText, tabs: [...document.querySelectorAll('.tab span')].map(x => x.innerText),
            sw: document.documentElement.scrollWidth, iw: window.innerWidth, chips: [...document.querySelectorAll('#home-hoods .hood-chip')].map(b => b.innerText.replace(/\\s+/g, ' ').trim())})''')
        check(zh['lang'] == 'zh' and zh['tabs'] == ['首页', '搜索', '行程', '设置'] and zh['sw'] <= zh['iw'], '中文 via header pill', str(zh['tabs']))
        zc = [c.replace(' ', '') for c in zh['chips']]
        check(zc[5] == '狎鸥亭·清潭12' and zc[6] == '新沙·林荫路7' and zc[7] == '延南洞即将上线', 'ZH region labels', str(zh['chips'][5:9]))
        await tab(page, 'home')
        await page.wait_for_timeout(300)
        await hide_toast(page)
        await page.screenshot(path=f'{OUT}/v6-2-home-zh-390.png')
        # 日本語 via header pill
        await page.click('#lang-btn')
        await page.wait_for_selector('#lang-menu:not([hidden])')
        await page.click('.lang-opt[data-lang="ja"]')
        await page.wait_for_timeout(420)
        ja = await page.evaluate('''() => ({lang: window.__GDS_LANG__, tabs: [...document.querySelectorAll('.tab span')].map(x => x.innerText), sw: document.documentElement.scrollWidth, iw: window.innerWidth,
            chips: [...document.querySelectorAll('#home-hoods .hood-chip')].map(b => b.innerText.replace(/\\s+/g, ' ').trim())})''')
        check(ja['lang'] == 'ja' and ja['tabs'] == ['ホーム', '検索', 'プラン', '設定'] and ja['sw'] <= ja['iw'], '日本語 via header pill', str(ja['tabs']))
        check(ja['chips'][5] == 'アプグジョン・チョンダム 12' and ja['chips'][7] == 'ヨンナム 準備中', 'JA region labels', str(ja['chips'][5:9]))
        await page.evaluate("() => window.scrollTo(0, 0)")
        await page.wait_for_timeout(120)
        await page.screenshot(path=f'{OUT}/v6-2-home-ja-390.png')
        # back to English via Settings row
        await tab(page, 'settings')
        await page.click('#set-langs .set-lang[data-lang="en"]')
        await page.wait_for_timeout(420)
        en = await page.evaluate("() => ({lang: window.__GDS_LANG__, head: document.getElementById('lang-current').innerText, tabs: [...document.querySelectorAll('.tab span')].map(x => x.innerText), url: location.search})")
        check(en['lang'] == 'en' and en['head'] == 'EN' and 'lang=' not in en['url'], 'English restored, ?lang removed', json.dumps(en))
        # no replay-splash row in any of the four languages
        # splash replay is gone: ?splash=1 still forces the intro (1.2s + fade), no Settings button
        after_ko_rows = await page.evaluate("() => [...document.querySelectorAll('#view-settings .set-row')].map(r => r.innerText.replace(/\\s*\\n+\\s*/g, ' | ').trim())")
        check(not any('스플래시' in r or '캐릭터' in r for r in after_ko_rows), 'KO Settings has no splash-replay row', json.dumps(after_ko_rows, ensure_ascii=False)[:240])
        await page.goto(BASE + '?splash=1', wait_until='domcontentloaded')
        await page.wait_for_function('window.__GDS_READY__ === true', timeout=8000)
        await page.wait_for_timeout(260)
        rp = await page.evaluate("() => ({hidden: document.getElementById('splash').hidden, replay: !!document.querySelector('#replay-splash')})")
        check(not rp['hidden'] and not rp['replay'], '?splash=1 still shows the splash overlay (dev flag) — no Settings button', json.dumps(rp))
        await page.wait_for_timeout(1500)
        rp2 = await page.evaluate("() => ({hidden: document.getElementById('splash').hidden, cookie: document.cookie})")
        check(rp2['hidden'] and 'gds_seen_splash=1' in rp2['cookie'], 'forced splash auto-closes at 1.2s', json.dumps(rp2))

        # ══ G. FRESH VISITOR + ?hood=apgujeong deep link ═════════════════════
        print('G. FRESH VISITOR — empty My Plan · ?hood=apgujeong deep link')
        ctx3 = await new_ctx(browser)
        p3 = await ctx3.new_page()
        p3.on('console', lambda m: errors.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
        p3.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
        await p3.goto(BASE + '?hood=apgujeong', wait_until='domcontentloaded')
        await p3.wait_for_function('window.__GDS_READY__ === true', timeout=8000)
        await p3.wait_for_timeout(300)
        dl = await p3.evaluate('''() => ({checked: document.querySelector('#home-hoods .hood-chip[aria-checked="true"]').dataset.homeHood,
            steps: [...document.querySelectorAll('#route-list .step-name')].map(x => x.innerText), url: location.search})''')
        check(dl['checked'] == 'apgujeong' and dl['steps'] == ['My Shopper Gangnam', 'CELLPA by Cheongdam', 'Shinggomgom Nail'], '?hood=apgujeong deep link selects the focused area + its salons', json.dumps(dl, ensure_ascii=False))
        await tab(p3, 'plan')
        e0 = await p3.evaluate('''() => ({empty: !document.getElementById('plan-empty').hidden, list: document.querySelectorAll('#plan-list .step').length, ctaHidden: document.getElementById('plan-cta').hidden})''')
        check(e0['empty'] and e0['list'] == 0 and e0['ctaHidden'], 'fresh visitor sees the My Plan empty state until saved', json.dumps(e0))
        await p3.screenshot(path=f'{OUT}/v6-2-plan-empty-390.png')
        await p3.click('#plan-go-home')
        await p3.wait_for_timeout(280)
        await p3.click('#save-plan')
        await p3.wait_for_timeout(320)
        await p3.reload(wait_until='domcontentloaded')
        await p3.wait_for_function('window.__GDS_READY__ === true', timeout=8000)
        await p3.wait_for_timeout(280)
        await tab(p3, 'plan')
        pr = await p3.evaluate("() => ({steps: document.querySelectorAll('#plan-list .step').length, kicker: document.getElementById('plan-kicker').innerText, empty: !document.getElementById('plan-empty').hidden})")
        check(pr['steps'] == 3 and not pr['empty'] and pr['kicker'] == 'Apgujeong · Cheongdam · 3 stops', 'saved focused-area plan persists across reload', json.dumps(pr, ensure_ascii=False))
        await ctx3.close()

        # ══ H. header fit + console errors ══════════════════════════════════
        print('H. header fit + console errors')
        for lang in ['en', 'ko', 'zh', 'ja']:
            await page.click('#lang-btn')
            await page.wait_for_selector('#lang-menu:not([hidden])')
            await page.click(f'.lang-opt[data-lang="{lang}"]')
            await page.wait_for_timeout(320)
            hf = await page.evaluate('''() => { const b = document.getElementById('brand-btn').getBoundingClientRect(); const l = document.getElementById('lang-btn').getBoundingClientRect();
                const g = document.querySelector('.head-link').getBoundingClientRect(); return {brandRight: b.right, langLeft: l.left, langRight: l.right, iw: window.innerWidth, sw: document.documentElement.scrollWidth}; }''')
            check(hf['brandRight'] < hf['langLeft'] and hf['langRight'] <= hf['iw'] and hf['sw'] <= hf['iw'], f'header fits at 390px ({lang})', json.dumps(hf))
        await page.click('#lang-btn')
        await page.wait_for_timeout(150)
        await page.click('.lang-opt[data-lang="en"]')
        await page.wait_for_timeout(250)

        print('errors:', errors)
        check(len(errors) == 0, 'console errors = 0', str(errors[:4]))
        await browser.close()

    print()
    if FAILS:
        print(f'FAILED {len(FAILS)}:')
        for f in FAILS:
            print('  -', f)
        sys.exit(1)
    print('ALL CHECKS PASSED')

asyncio.run(main())
