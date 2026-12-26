#!/usr/bin/env python3
"""Playwright checks for Glow Day Seoul v6 preview (390x844).

Walks: cloud splash · 4-tab shell · modular home builder (hood, modules,
shop swap, save) · My Plan (copy DMs, per-DM, taxi, remove) · Search (107
KV salons, chips, filter sheet, PDP, + Add) · Settings (language x4 synced
both ways, guides, replay splash, info sheets) · overflow & console errors.
Takes the six report screenshots into OUT.

Usage: python3 tools/verify_v6.py [base_url] [out_dir]
"""
import asyncio, os, sys, json
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8801/'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/tmp/gds-v6-shots'
os.makedirs(OUT, exist_ok=True)

UA = ('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 '
      '(KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1')

FAILS = []
NOTES = []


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


async def new_ctx(browser, cookies=None):
    ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                                    is_mobile=True, has_touch=True, user_agent=UA,
                                    permissions=['clipboard-read', 'clipboard-write'])
    await ctx.add_cookies([{'name': 'gds_seen_splash', 'value': '1', 'url': BASE}])
    return ctx


async def tab(page, name):
    await page.click(f'.tab[data-tab="{name}"]')
    await page.wait_for_timeout(260)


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
                shadeTop: getComputedStyle(document.querySelector('.splash-shade')).backgroundImage,
                imgSrc: img ? img.currentSrc : '', nw: img ? img.naturalWidth : 0, nh: img ? img.naturalHeight : 0,
                imgAlt: img ? img.getAttribute('alt') : '',
                inner: s ? s.innerText.trim() : '',
                line: (document.getElementById('splash-line') || {}).innerText || '',
                lineSize: document.getElementById('splash-line') ? getComputedStyle(document.getElementById('splash-line')).fontSize : '',
                lineColor: document.getElementById('splash-line') ? getComputedStyle(document.getElementById('splash-line')).color : '',
                sw: document.documentElement.scrollWidth, iw: window.innerWidth
            };
        }''')
        print('   ', sp)
        check(sp['splashVisible'], 'splash visible on ?splash=1 at 260ms')
        check(not sp['titleEl'], 'no #splash-title overlay element')
        check('Glow Day Seoul' not in sp['inner'], 'no duplicate "Glow Day Seoul" text over the art', sp['inner'])
        check(sp['inner'] == sp['line'] and len(sp['line']) > 5, 'only the one tiny line inside splash', sp['inner'])
        check('linear-gradient' in sp['shadeTop'] and 'rgba(0, 0, 0, 0.42)' in sp['shadeTop'] and '30%' not in sp['shadeTop'].split(',')[0], 'top dark gradient removed (bottom-only shade)', sp['shadeTop'])
        check('hero-hanbok-4-splash.webp?v=20261226d' in sp['imgSrc'], 'splash art is the cloud webp with ?v=20261226d', sp['imgSrc'])
        check(sp['nw'] == 720 and sp['nh'] == 1280, 'splash art 720x1280', f"{sp['nw']}x{sp['nh']}")
        check(sp['imgAlt'] == 'Glow Day Seoul', 'alt text kept for accessibility', sp['imgAlt'])
        check(sp['lineSize'] == '12.5px' and '0.9' in sp['lineColor'], 'bottom line 12.5px rgba(255,255,255,.9)', f"{sp['lineSize']} {sp['lineColor']}")
        check(sp['sw'] <= sp['iw'], 'splash no horizontal overflow', f"{sp['sw']} vs {sp['iw']}")
        await page.screenshot(path=f'{OUT}/v6-splash-390.png')
        await page.wait_for_timeout(700)
        mid = await page.evaluate("() => ({hidden: document.getElementById('splash').hidden})")
        check(not mid['hidden'], 'splash still up at ~960ms (1.2s hold)')
        await page.wait_for_timeout(600)
        after = await page.evaluate('''() => ({hidden: document.getElementById('splash').hidden,
            cls: document.getElementById('splash').className, cookie: document.cookie,
            bodyCls: document.body.className})''')
        print('   ', after)
        check(after['hidden'], 'splash auto-closed after 1.2s + 0.3s fade')
        check('gds_seen_splash=1' in after['cookie'], 'cookie gds_seen_splash=1 set', after['cookie'])
        check('splash-open' not in after['bodyCls'], 'body scroll unlocked')

        # reload → no splash
        await page.goto(BASE, wait_until='domcontentloaded')
        await page.wait_for_timeout(320)
        re = await page.evaluate("() => ({hidden: document.getElementById('splash').hidden, ready: window.__GDS_READY__})")
        check(re['hidden'], 'revisit within 24h → splash not shown', json.dumps(re))

        # tap skip in a fresh context
        ctx2 = await browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, user_agent=UA)
        p2 = await ctx2.new_page()
        await p2.goto(BASE + '?splash=1', wait_until='domcontentloaded')
        await p2.wait_for_timeout(200)
        await p2.click('#splash', position={'x': 195, 'y': 400})
        await p2.wait_for_timeout(500)
        skip = await p2.evaluate("() => ({hidden: document.getElementById('splash').hidden, cookie: document.cookie})")
        check(skip['hidden'] and 'gds_seen_splash=1' in skip['cookie'], 'tap anywhere skips splash immediately', json.dumps(skip))
        await ctx2.close()
        await ctx.close()

        # ══ B. HOME BUILDER ═════════════════════════════════════════════════
        print('B. HOME — modular route builder')
        ctx = await new_ctx(browser)
        page = await ctx.new_page()
        page.on('console', lambda m: errors.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
        await page.goto(BASE, wait_until='domcontentloaded')
        await page.wait_for_function('window.__GDS_READY__ === true', timeout=8000)
        await page.wait_for_timeout(300)
        boot = await page.evaluate('''() => ({
            view: document.body.getAttribute('data-view'),
            src: window.__GDS_CATALOG_SOURCE__,
            tabs: [...document.querySelectorAll('.tab')].map(b => b.innerText.replace(/\\s+/g, ' ').trim()),
            tabCols: getComputedStyle(document.querySelector('.tabbar-inner')).gridTemplateColumns.split(' ').length,
            hoods: [...document.querySelectorAll('.hood-tile')].map(b => b.innerText.trim()),
            hoodChecked: [...document.querySelectorAll('.hood-tile[aria-checked="true"]')].map(b => b.dataset.homeHood),
            mods: [...document.querySelectorAll('.mod-block')].map(b => ({id: b.dataset.mod, on: b.classList.contains('is-on'), label: b.querySelector('.mod-block-name').innerText, sub: b.querySelector('.mod-block-sub').innerText})),
            soon: [...document.querySelectorAll('.mod-soon-chip')].map(b => b.innerText.replace(/\\s+/g, ' ').trim()),
            steps: [...document.querySelectorAll('#route-list .step')].map(s => ({time: s.querySelector('.step-time').innerText, dur: s.querySelector('.step-dur').innerText, cat: s.querySelector('.step-cat').innerText, name: s.querySelector('.step-name').innerText, meta: s.querySelector('.step-meta').innerText, actions: [...s.querySelectorAll('.step-act')].map(a => a.innerText.trim())})),
            summary: document.getElementById('route-summary').innerText,
            cta: document.getElementById('save-plan-label').innerText,
            hero: !!document.querySelector('.hero-card, #hero-card, .course-row, #course-row')
        })''')
        print('   ', json.dumps(boot, ensure_ascii=False)[:1400])
        check(boot['view'] == 'home', 'home is the first tab/view', boot['view'])
        check(boot['src'] == 'kv', 'catalog from /api/shops KV', boot['src'])
        check(boot['tabs'] == ['Home', 'Search', 'My Plan', 'Settings'], '4 tab labels EN', str(boot['tabs']))
        check(boot['tabCols'] == 4, 'tab bar is a 4-column grid')
        check(len(boot['hoods']) == 4 and boot['hoods'] == ['Seongsu', 'Hongdae', 'Myeongdong', 'Gangnam'], '4 neighbourhood tiles', str(boot['hoods']))
        check(boot['hoodChecked'] == ['seongsu'], 'Seongsu selected by default')
        check(len(boot['mods']) == 5, '5 treatment modules (all in catalogue)', str([m['id'] for m in boot['mods']]))
        check([m['id'] for m in boot['mods'] if m['on']] == ['color', 'headspa', 'nails'], 'popular three pre-switched on', str([(m['id'], m['on']) for m in boot['mods']]))
        check(len(boot['steps']) == 3, 'route assembled with 3 steps before any tap', str(len(boot['steps'])))
        check([s['time'] for s in boot['steps']] == ['10:00', '11:30', '13:30'], 'steps at 10:00 · 11:30 · 13:30', str([s['time'] for s in boot['steps']]))
        check(all(s['name'] and s['meta'] for s in boot['steps']), 'every step shows shop name + station/rating meta')
        check(all(s['actions'] == ['Change shop'] for s in boot['steps']), 'every step has a Change shop button', str([s['actions'] for s in boot['steps']]))
        check(not boot['hero'], 'old hero card / course templates removed')
        check('Save to My Plan · Copy DMs' == boot['cta'], 'sticky CTA label', boot['cta'])
        check(len(boot['soon']) == 3, 'coming-soon chips shown (Skin Care · Lash & Brow · K-Pop Hair)', str(boot['soon']))
        await no_overflow(page, 'home EN')
        await page.screenshot(path=f'{OUT}/v6-home-390.png')

        # sticky CTA is above the tab bar and visible in viewport
        pos = await page.evaluate('''() => { const c = document.getElementById('home-cta').getBoundingClientRect();
            const t = document.getElementById('tabbar').getBoundingClientRect(); const txt = document.querySelector('#tab-plan span').getBoundingClientRect();
            const rows = [...document.querySelectorAll('.tab span')].map(s => ({t: s.innerText, sw: s.scrollWidth, cw: s.clientWidth, lines: Math.round(s.getBoundingClientRect().height / 14)})); return {ctaBottom: Math.round(c.bottom), tabTop: Math.round(t.top), tabH: Math.round(t.height), rows}; }''')
        check(abs(pos['ctaBottom'] - pos['tabTop']) <= 2 and pos['tabH'] >= 58, 'sticky CTA sits right above the tab bar', json.dumps(pos))
        check(all(r['sw'] <= r['cw'] + 1 and r['lines'] <= 1 for r in pos['rows']), 'tab labels one line, not clipped (EN)', json.dumps(pos['rows']))

        # toggle Makeup on → 4 steps and 14:45
        await page.click('.mod-block[data-mod="makeup"]')
        await page.wait_for_timeout(250)
        st4 = await page.evaluate('''() => [...document.querySelectorAll('#route-list .step')].map(s => ({t: s.querySelector('.step-time').innerText, n: s.querySelector('.step-name').innerText, c: s.querySelector('.step-cat').innerText}))''')
        print('   +makeup', st4)
        check(len(st4) == 4 and st4[3]['t'] == '14:45' and st4[3]['c'] == 'Makeup', 'turning Makeup on adds a 14:45 step', str(st4))
        await page.click('.mod-block[data-mod="makeup"]')
        await page.wait_for_timeout(200)
        st3 = await page.evaluate("() => document.querySelectorAll('#route-list .step').length")
        check(st3 == 3, 'turning Makeup off removes the step', str(st3))

        # toggle Personal color off → 2 steps
        await page.click('.mod-block[data-mod="color"]')
        await page.wait_for_timeout(200)
        st2 = await page.evaluate('''() => [...document.querySelectorAll('#route-list .step')].map(s => ({t: s.querySelector('.step-time').innerText, c: s.querySelector('.step-cat').innerText}))''')
        check(len(st2) == 2 and st2[0]['t'] == '10:00' and st2[0]['c'] == 'Head spa', 'turning Personal color off leaves 2 steps', str(st2))
        await page.click('.mod-block[data-mod="color"]')
        await page.wait_for_timeout(200)

        # coming-soon chip → toast only
        await page.evaluate("() => document.querySelector('.mod-soon-chip[data-soon=\"lash\"]').scrollIntoView({block: 'center'})")
        await page.wait_for_timeout(150)
        await page.click('.mod-soon-chip[data-soon="lash"]')
        await page.wait_for_timeout(120)
        toast = await txt(page, '#toast')
        check(toast and ('coming soon' in toast.lower() or '준비' in toast), 'coming-soon chip gives a toast, no empty step', str(toast))
        check(await page.evaluate("() => document.querySelectorAll('#route-list .step').length") == 3, 'coming-soon chip adds no empty step')
        await page.wait_for_timeout(100)

        # switch hood → Hongdae shops
        await page.click('.hood-tile[data-home-hood="hongdae"]')
        await page.wait_for_timeout(300)
        hd = await page.evaluate('''() => ({checked: document.querySelector('.hood-tile[aria-checked="true"]').dataset.homeHood,
            steps: [...document.querySelectorAll('#route-list .step .step-name')].map(n => n.innerText),
            subs: [...document.querySelectorAll('.mod-block-sub')].map(n => n.innerText)})''')
        print('   hongdae', hd)
        check(hd['checked'] == 'hongdae', 'Hongdae selected')
        check(hd['steps'][0] != boot['steps'][0]['name'], 'shops auto-matched to Hongdae', str(hd['steps']))
        check('5 salons' in hd['subs'][1] or '6 salons' in hd['subs'][1], 'module counts updated for Hongdae', str(hd['subs']))
        await page.click('.hood-tile[data-home-hood="seongsu"]')
        await page.wait_for_timeout(300)
        back = await page.evaluate("() => [...document.querySelectorAll('#route-list .step .step-name')].map(n => n.innerText)")
        check(back == [s['name'] for s in boot['steps']], 'back to Seongsu restores its picks', str(back))

        # change shop via bottom sheet
        await page.click('#route-list .step[data-step="color"] [data-change="color"]')
        await page.wait_for_selector('#pick-backdrop:not([hidden])')
        await page.wait_for_timeout(200)
        pk = await page.evaluate('''() => ({title: document.getElementById('pick-title').innerText, sub: document.getElementById('pick-sub').innerText,
            rows: [...document.querySelectorAll('#pick-list .pick-row')].map(r => ({id: r.dataset.pick, name: r.querySelector('.pick-name').innerText, meta: r.querySelector('.pick-meta').innerText, active: r.classList.contains('is-active')}))})''')
        print('   picker', pk)
        check(len(pk['rows']) == 4 and sum(1 for r in pk['rows'] if r['active']) == 1, 'picker lists the 4 Seongsu personal colour salons', str([r['name'] for r in pk['rows']]))
        check(all(r['meta'] for r in pk['rows']), 'picker rows show station + rating meta')
        other = [r for r in pk['rows'] if not r['active']][0]
        await page.click(f'#pick-list .pick-row[data-pick="{other["id"]}"]')
        await page.wait_for_timeout(350)
        sw = await page.evaluate('''() => ({hidden: document.getElementById('pick-backdrop').hidden,
            name: document.querySelector('#route-list .step[data-step="color"] .step-name').innerText, toast: document.getElementById('toast').innerText})''')
        check(sw['hidden'] and sw['name'] == other['name'], 'picking another salon swaps the step in place', json.dumps(sw, ensure_ascii=False))
        await page.screenshot(path=f'{OUT}/v6-home-swapped-390.png')
        # swap back to the original pick
        await page.click('#route-list .step[data-step="color"] [data-change="color"]')
        await page.wait_for_selector('#pick-backdrop:not([hidden])')
        orig_id = await page.evaluate("(n) => [...document.querySelectorAll('#pick-list .pick-row')].find(r => r.querySelector('.pick-name').innerText === n).dataset.pick", boot['steps'][0]['name'])
        await page.click(f'#pick-list .pick-row[data-pick="{orig_id}"]')
        await page.wait_for_timeout(300)
        rn = await txt(page, '#route-list .step[data-step="color"] .step-name')
        check(rn == boot['steps'][0]['name'], 'swap back restores the original salon', str(rn))

        # ══ C. SAVE → MY PLAN ═══════════════════════════════════════════════
        print('C. SAVE → MY PLAN')
        await page.click('#save-plan')
        await page.wait_for_timeout(400)
        plan = await page.evaluate('''() => ({view: document.body.getAttribute('data-view'), hidden: document.getElementById('view-plan').hidden,
            kicker: document.getElementById('plan-kicker').innerText, range: document.getElementById('plan-range').innerText,
            steps: [...document.querySelectorAll('#plan-list .step')].map(s => ({t: s.querySelector('.step-time').innerText, n: s.querySelector('.step-name').innerText, acts: [...s.querySelectorAll('.step-act')].map(a => a.innerText.trim())})),
            ctaLabel: document.getElementById('copy-all-label').innerText, empty: document.getElementById('plan-empty').hidden,
            toast: document.getElementById('toast').innerText, tabActive: document.querySelector('.tab.is-active').dataset.tab})''')
        print('   ', json.dumps(plan, ensure_ascii=False)[:900])
        check(plan['view'] == 'plan' and not plan['hidden'], 'CTA saves and moves to My Plan tab', plan['view'])
        check(plan['tabActive'] == 'plan', 'tab bar highlights My Plan')
        check(len(plan['steps']) == 3 and plan['empty'], 'My Plan lists the 3 saved steps')
        check(plan['steps'][0]['acts'] == ['Change shop', 'Copy DM', 'Remove'], 'plan step actions: Change shop · Copy DM · Remove', str(plan['steps'][0]['acts']))
        check('Copy all 3 Korean DMs' == plan['ctaLabel'], 'copy-all label', plan['ctaLabel'])
        check('Saved to My Plan' in plan['toast'] or 'saved' in plan['toast'].lower(), 'saved toast shown', plan['toast'])
        await page.evaluate("() => document.getElementById('toast').hidden = true")
        await no_overflow(page, 'plan EN')
        await page.screenshot(path=f'{OUT}/v6-plan-390.png')

        # home CTA label now update
        await tab(page, 'home')
        lab = await txt(page, '#save-plan-label')
        check(lab == 'Update My Plan · Copy DMs', 'home CTA becomes Update after save', str(lab))

        # copy all DMs
        await tab(page, 'plan')
        await page.click('#copy-all')
        await page.wait_for_timeout(350)
        clip = await page.evaluate("() => navigator.clipboard.readText()")
        c_toast = await txt(page, '#toast')
        print('   clipboard(all) first 90:', clip[:90].replace('\n', ' / '))
        check('1. ' in clip and '2. ' in clip and '3. ' in clip and '어머니' not in clip and ('안녕하세요' in clip or '문의' in clip), 'copy all puts 3 numbered Korean DMs on the clipboard', clip[:120])
        check('3 Korean DMs copied' in c_toast or '복사' in c_toast, 'copy-all toast', str(c_toast))
        # copy one
        await page.click('#plan-list .step[data-step="headspa"] [data-dm="headspa"]')
        await page.wait_for_timeout(300)
        clip1 = await page.evaluate("() => navigator.clipboard.readText()")
        check(clip1 and '1. ' not in clip1 and '2. ' not in clip1.split('\n')[0] and len(clip1) > 30, 'per-shop DM copy copies only that shop', clip1[:80])
        # remove step
        await page.click('#plan-list .step[data-step="nails"] [data-remove="nails"]')
        await page.wait_for_timeout(350)
        rem = await page.evaluate("() => ({n: document.querySelectorAll('#plan-list .step').length, toast: document.getElementById('toast').innerText})")
        check(rem['n'] == 2, 'Remove takes the step out of My Plan', json.dumps(rem, ensure_ascii=False))
        # add it back from Home
        await tab(page, 'home')
        await page.click('.mod-block[data-mod="nails"]')
        await page.wait_for_timeout(250)
        await page.click('#save-plan')
        await page.wait_for_timeout(350)
        n_back = await page.evaluate("() => document.querySelectorAll('#plan-list .step').length")
        check(n_back == 3, 're-switching Nails and updating restores 3 steps', str(n_back))
        toast2 = await txt(page, '#toast')
        check('updated' in (toast2 or '').lower(), 'update toast on second save', str(toast2))
        await page.evaluate("() => document.getElementById('toast').hidden = true")

        # taxi card
        await page.click('#open-taxi')
        await page.wait_for_selector('#taxi-backdrop:not([hidden])')
        await page.wait_for_timeout(250)
        taxi = await page.evaluate('''() => ({title: document.getElementById('taxi-title').innerText,
            chips: [...document.querySelectorAll('#taxi-stops .stop-chip')].map(c => c.innerText.trim()),
            name: (document.querySelector('#taxi-card .taxi-name') || {}).innerText, station: (document.querySelector('#taxi-card .taxi-station') || {}).innerText})''')
        print('   taxi', json.dumps(taxi, ensure_ascii=False))
        check(taxi['name'] and taxi['station'], 'taxi sheet shows Korean salon name + station', json.dumps(taxi, ensure_ascii=False))
        check(len(taxi['chips']) == 3, 'taxi sheet has 3 destination chips')
        await page.screenshot(path=f'{OUT}/v6-plan-taxi-390.png')
        await page.click('#taxi-close')
        await page.wait_for_timeout(200)

        # ══ D. SEARCH ═══════════════════════════════════════════════════════
        print('D. SEARCH — 107 KV salons, PDP, + Add')
        await tab(page, 'search')
        await page.wait_for_timeout(250)
        s0 = await page.evaluate('''() => ({title: document.getElementById('search-title').innerText, sub: document.getElementById('search-sub').innerText,
            count: document.getElementById('search-count').innerText, rows: document.querySelectorAll('#search-list .sx-row').length,
            hoods: [...document.querySelectorAll('#search-hoods .cat-chip')].map(c => c.innerText), cats: [...document.querySelectorAll('#search-cats .cat-chip')].map(c => c.innerText),
            first: [...document.querySelectorAll('#search-list .sx-row')].slice(0, 3).map(r => ({n: r.querySelector('.sx-name').innerText, m: r.querySelector('.sx-meta').innerText, add: r.querySelector('.sx-add').innerText}))})''')
        print('   ', json.dumps(s0, ensure_ascii=False)[:600])
        check(s0['rows'] == 107 and '107' in s0['count'], 'all 107 salons listed from KV', s0['count'])
        check(s0['hoods'] == ['All Seoul', 'Seongsu', 'Hongdae', 'Myeongdong', 'Gangnam'], 'hood chips', str(s0['hoods']))
        check(s0['cats'] == ['All', 'Personal color', 'Head spa', 'Nails', 'Makeup', 'Photo'], 'category chips', str(s0['cats']))
        await page.screenshot(path=f'{OUT}/v6-search-390.png')
        # hood chip → Gangnam
        await page.click('#search-hoods .cat-chip[data-sxhood="gangnam"]')
        await page.wait_for_timeout(250)
        gn = await page.evaluate('''() => ({count: document.getElementById('search-count').innerText, rows: document.querySelectorAll('#search-list .sx-row').length,
            metas: [...document.querySelectorAll('#search-list .sx-meta')].slice(0, 3).map(m => m.innerText)})''')
        check(gn['rows'] == 31 and 'Gangnam' not in gn['metas'][0], 'Gangnam chip → 31 salons, hood omitted from meta', json.dumps(gn, ensure_ascii=False))
        await page.click('#search-hoods .cat-chip[data-sxhood="all"]')
        await page.wait_for_timeout(200)
        # category chip + search
        await page.click('#search-cats .cat-chip[data-sxcat="headspa"]')
        await page.wait_for_timeout(200)
        hs = await page.evaluate("() => ({n: document.querySelectorAll('#search-list .sx-row').length, count: document.getElementById('search-count').innerText})")
        check(hs['n'] == 25, 'Head spa chip → 25 salons', json.dumps(hs))
        await page.click('#search-cats .cat-chip[data-sxcat="all"]')
        await page.fill('#search-input', 'seongsu')
        await page.wait_for_timeout(450)
        q1 = await page.evaluate("() => ({n: document.querySelectorAll('#search-list .sx-row').length, count: document.getElementById('search-count').innerText})")
        check(q1['n'] == 24, 'typing "seongsu" → 24 salons', json.dumps(q1))
        await page.fill('#search-input', 'zzzz')
        await page.wait_for_timeout(450)
        emp = await page.evaluate("() => ({empty: !document.getElementById('search-empty').hidden, rows: document.querySelectorAll('#search-list .sx-row').length})")
        check(emp['empty'] and emp['rows'] == 0, 'no-match empty state', json.dumps(emp))
        await page.click('#search-reset')
        await page.wait_for_timeout(300)
        check((await page.evaluate("() => document.querySelectorAll('#search-list .sx-row').length")) == 107, 'reset shows all 107 again')

        # filter sheet
        await page.click('#search-filter')
        await page.wait_for_selector('#opt-backdrop:not([hidden])')
        await page.wait_for_timeout(200)
        await page.click('#opt-flags .opt-chip[data-flag="en"]')
        await page.wait_for_timeout(200)
        await page.click('#opt-sort .opt-chip[data-sort="az"]')
        await page.wait_for_timeout(200)
        optTxt = await txt(page, '#opt-apply')
        await page.click('#opt-apply')
        await page.wait_for_timeout(300)
        f = await page.evaluate('''() => ({n: document.querySelectorAll('#search-list .sx-row').length, label: document.getElementById('search-filter-label').innerText,
            names: [...document.querySelectorAll('#search-list .sx-name')].slice(0, 4).map(x => x.innerText), count: document.getElementById('search-count').innerText})''')
        print('   filter', optTxt, json.dumps(f, ensure_ascii=False))
        check('Filter · 2' == f['label'], 'filter button shows active count', f['label'])
        check(f['names'] == sorted(f['names'], key=str.lower) and f['n'] < 107, 'A–Z + English OK applied', json.dumps(f, ensure_ascii=False))
        await page.screenshot(path=f'{OUT}/v6-search-filtered-390.png')
        await page.click('#search-filter')
        await page.wait_for_timeout(200)
        await page.click('#opt-flags .opt-chip[data-flag="en"]')
        await page.click('#opt-sort .opt-chip[data-sort="recommended"]')
        await page.click('#opt-apply')
        await page.wait_for_timeout(250)

        # PDP + add to plan
        await page.click('#search-list .sx-row:nth-child(2) .sx-row-main')
        await page.wait_for_selector('#pdp-backdrop:not([hidden])')
        await page.wait_for_timeout(250)
        pdp = await page.evaluate('''() => { const b = document.getElementById('pdp-body'); return {
            name: b.querySelector('.pdp-name').innerText, kicker: b.querySelector('.pdp-kicker').innerText, note: b.querySelector('.pdp-note').innerText,
            facts: [...b.querySelectorAll('.pdp-fact')].map(f => f.innerText.replace(/\\s*\\n+\\s*/g, ': ')),
            links: [...b.querySelectorAll('.pdp-links a')].map(a => ({t: a.innerText, href: a.getAttribute('href')})),
            cta: [...b.querySelectorAll('.pdp-cta-row button')].map(x => x.innerText.trim()), dm: b.querySelector('.dm-text').innerText.slice(0, 40) }; }''')
        print('   pdp', json.dumps(pdp, ensure_ascii=False)[:700])
        check(pdp['name'] and pdp['note'] and pdp['dm'], 'PDP shows name, intro note and Korean DM')
        check(any('Price' in f for f in pdp['facts']) and any('Booking' in f for f in pdp['facts']) and any('Location' in f for f in pdp['facts']), 'PDP facts: Price · Booking · Location', str(pdp['facts']))
        check(any(l['t'] == 'Instagram' and l['href'].startswith('https://ig.me/m/') for l in pdp['links']) or any('Book' in l['t'] for l in pdp['links']), 'PDP links: Book / Instagram / Map', str(pdp['links']))
        check('+ Add to My Plan' in pdp['cta'], 'PDP primary CTA "+ Add to My Plan"', str(pdp['cta']))
        await page.screenshot(path=f'{OUT}/v6-search-pdp-390.png')
        await page.click('#pdp-body .pdp-cta[data-action="add-plan"]')
        await page.wait_for_timeout(400)
        after_add = await page.evaluate('''() => ({toast: document.getElementById('toast').innerText,
            inplan: !!document.querySelector('#pdp-body .pdp-inplan'), cta: [...document.querySelectorAll('#pdp-body .pdp-cta-row button')].map(x => x.innerText.trim())})''')
        check(after_add['inplan'], '+ Add switches the PDP to "In My Plan"', json.dumps(after_add, ensure_ascii=False))
        print('   add toast', after_add['toast'])
        await page.click('#pdp-close')
        await page.wait_for_timeout(250)
        rowadd = await page.evaluate("() => [...document.querySelectorAll('#search-list .sx-add.is-in')].length")
        check(rowadd >= 1, 'search row shows ✓ In plan after adding', str(rowadd))
        await tab(page, 'plan')
        pl2 = await page.evaluate('''() => ({n: document.querySelectorAll('#plan-list .step').length,
            names: [...document.querySelectorAll('#plan-list .step-name')].map(x => x.innerText),
            times: [...document.querySelectorAll('#plan-list .step-time')].map(x => x.innerText)})''')
        print('   plan after add', json.dumps(pl2, ensure_ascii=False))
        check(pl2['n'] == 4, 'plan now has 4 steps (added salon from Search)', str(pl2['n']))
        check(pdp['name'] in pl2['names'], 'added salon appears in My Plan', str(pl2['names']))
        # remove it again to keep the plan at the default 3
        cat_added = await page.evaluate("(n) => { const li=[...document.querySelectorAll('#plan-list .step')].find(s => s.querySelector('.step-name').innerText === n); return li ? li.dataset.step : null; }", pdp['name'])
        await page.click(f'#plan-list .step[data-step="{cat_added}"] [data-remove="{cat_added}"]')
        await page.wait_for_timeout(250)
        await page.evaluate("() => document.getElementById('toast').hidden = true")

        # ══ E. SETTINGS + LANGUAGES ═════════════════════════════════════════
        print('E. SETTINGS + LANGUAGES')
        await tab(page, 'settings')
        await page.wait_for_timeout(250)
        set0 = await page.evaluate('''() => ({langs: [...document.querySelectorAll('#set-langs .set-lang')].map(b => ({l: b.dataset.lang, t: b.querySelector('.set-row-title').innerText, checked: b.getAttribute('aria-checked')})),
            rows: [...document.querySelectorAll('#view-settings .set-row')].map(r => r.innerText.replace(/\\s*\\n+\\s*/g, ' | ').trim()),
            guide: (() => { const a = document.querySelector('#view-settings a.set-row'); return {href: a.getAttribute('href'), target: a.getAttribute('target')}; })()})''')
        print('   ', json.dumps(set0, ensure_ascii=False)[:800])
        check([l['t'] for l in set0['langs']] == ['English', '한국어', '中文', '日本語'], '4 language options', str(set0['langs']))
        check(set0['langs'][0]['checked'] == 'true', 'English checked by default')
        check(set0['guide']['href'] == 'https://glowdayseoul.pages.dev/guides/' and set0['guide']['target'] == '_blank', 'Guides link opens /guides/', str(set0['guide']))
        check(not any('Replay the intro splash' in r for r in set0['rows']) and any('Service info' in r for r in set0['rows']) and any('Data & sources' in r for r in set0['rows']), 'settings rows: no splash replay · service info · data & sources')
        await no_overflow(page, 'settings EN')
        await page.screenshot(path=f'{OUT}/v6-settings-390.png')

        # info sheets
        await page.click('#view-settings [data-info="about"]')
        await page.wait_for_selector('#info-backdrop:not([hidden])')
        await page.wait_for_timeout(200)
        it = await txt(page, '#info-body')
        check(it and 'Glow Day Seoul is a free planner' in it, 'Service info sheet opens', str(it)[:80])
        await page.click('#info-close')
        await page.wait_for_timeout(200)
        await page.click('#view-settings [data-info="data"]')
        await page.wait_for_selector('#info-backdrop:not([hidden])')
        await page.wait_for_timeout(200)
        dt = await txt(page, '#info-body')
        check(dt and '107 salons' in dt and '59 / 107' in dt, 'Data & sources sheet: 107 salons and 59 / 107 rated', str(dt)[:120])
        await page.click('#info-close')
        await page.wait_for_timeout(200)

        # language via Settings → 한국어
        await page.click('#set-langs .set-lang[data-lang="ko"]')
        await page.wait_for_timeout(400)
        ko = await page.evaluate('''() => ({lang: window.__GDS_LANG__, htmlLang: document.documentElement.lang, head: document.getElementById('lang-current').innerText,
            tabs: [...document.querySelectorAll('.tab span')].map(x => x.innerText), title: document.querySelector('.home-title').innerText,
            settingsTitle: document.getElementById('settings-title').innerText, checked: [...document.querySelectorAll('#set-langs .set-lang[aria-checked="true"]')].map(b => b.dataset.lang),
            url: location.search, rowTitle: document.getElementById('set-lang-label').innerText, tabOverflow: [...document.querySelectorAll('.tab span')].map(s => ({t: s.innerText, sw: s.scrollWidth, cw: s.clientWidth}))})''')
        print('   ko', json.dumps(ko, ensure_ascii=False))
        check(ko['lang'] == 'ko' and ko['head'] == '한국어' and ko['htmlLang'] == 'ko', 'Settings → 한국어 syncs header pill and <html lang>', json.dumps(ko, ensure_ascii=False))
        check(ko['tabs'] == ['홈', '검색', '일정', '설정'], 'KO tab labels 홈 · 검색 · 일정 · 설정', str(ko['tabs']))
        check(ko['checked'] == ['ko'] and 'lang=ko' in ko['url'], 'KO row checked + ?lang=ko in URL')
        check(all(s['sw'] <= s['cw'] + 1 for s in ko['tabOverflow']), 'KO tab labels fit on one line', json.dumps(ko['tabOverflow'], ensure_ascii=False))
        await no_overflow(page, 'settings KO')
        await page.screenshot(path=f'{OUT}/v6-settings-ko-390.png')
        await tab(page, 'home')
        await page.wait_for_timeout(300)
        await no_overflow(page, 'home KO')
        await page.screenshot(path=f'{OUT}/v6-home-ko-390.png')
        kho = await page.evaluate('''() => ({cta: document.getElementById('save-plan-label').innerText, sum: document.getElementById('route-summary').innerText,
            mods: [...document.querySelectorAll('.mod-block-name')].map(x => x.innerText), hoods: [...document.querySelectorAll('.hood-tile-name')].map(x => x.innerText),
            stepcat: document.querySelector('#route-list .step-cat').innerText, meta: document.querySelector('#route-list .step-meta').innerText, soon: [...document.querySelectorAll('.mod-soon-chip')].map(x => x.innerText.trim())})''')
        print('   home ko', json.dumps(kho, ensure_ascii=False))
        check(kho['cta'] == '내 일정에 저장 · DM 복사' or kho['cta'] == '내 일정 업데이트 · DM 복사', 'KO CTA label', kho['cta'])
        check(kho['mods'] == ['퍼스널컬러', '헤드스파', '네일', '메이크업', '프로필 사진'], 'KO module labels', str(kho['mods']))
        # header pill → 中文
        await page.click('#lang-btn')
        await page.wait_for_selector('#lang-menu:not([hidden])')
        await page.click('.lang-opt[data-lang="zh"]')
        await page.wait_for_timeout(400)
        zh = await page.evaluate('''() => ({lang: window.__GDS_LANG__, head: document.getElementById('lang-current').innerText, tabs: [...document.querySelectorAll('.tab span')].map(x => x.innerText),
            title: document.querySelector('.home-title').innerText, sw: document.documentElement.scrollWidth, iw: window.innerWidth, tabOverflow: [...document.querySelectorAll('.tab span')].map(s => ({t: s.innerText, sw: s.scrollWidth, cw: s.clientWidth}))})''')
        print('   zh', json.dumps({k: zh[k] for k in zh if k != 'tabOverflow'}, ensure_ascii=False))
        check(zh['lang'] == 'zh' and zh['tabs'] == ['首页', '搜索', '行程', '设置'], 'header pill → 中文, tabs 首页 · 搜索 · 行程 · 设置', str(zh['tabs']))
        check(zh['sw'] <= zh['iw'], 'no overflow in 中文')
        await page.screenshot(path=f'{OUT}/v6-home-zh-390.png')
        await tab(page, 'settings')
        zset = await page.evaluate("() => ({checked: [...document.querySelectorAll('#set-langs .set-lang[aria-checked=\"true\"]')].map(b => b.dataset.lang), title: document.getElementById('settings-title').innerText})")
        check(zset['checked'] == ['zh'] and zset['title'] == '设置', 'settings row synced to 中文 from header pill', json.dumps(zset, ensure_ascii=False))
        # 日本語 via header
        await page.click('#lang-btn')
        await page.wait_for_selector('#lang-menu:not([hidden])')
        await page.click('.lang-opt[data-lang="ja"]')
        await page.wait_for_timeout(400)
        ja = await page.evaluate('''() => ({lang: window.__GDS_LANG__, head: document.getElementById('lang-current').innerText, tabs: [...document.querySelectorAll('.tab span')].map(x => x.innerText),
            title: document.querySelector('.home-title').innerText, sw: document.documentElement.scrollWidth, iw: window.innerWidth})''')
        check(ja['lang'] == 'ja' and ja['tabs'] == ['ホーム', '検索', 'プラン', '設定'], 'header pill → 日本語, tabs ホーム · 検索 · プラン · 設定', str(ja['tabs']))
        check(ja['sw'] <= ja['iw'], 'no overflow in 日本語')
        await tab(page, 'home')
        await page.wait_for_timeout(250)
        await page.screenshot(path=f'{OUT}/v6-home-ja-390.png')
        # back to English via Settings row
        await tab(page, 'settings')
        await page.click('#set-langs .set-lang[data-lang="en"]')
        await page.wait_for_timeout(400)
        en = await page.evaluate("() => ({lang: window.__GDS_LANG__, head: document.getElementById('lang-current').innerText, tabs: [...document.querySelectorAll('.tab span')].map(x => x.innerText), url: location.search})")
        check(en['lang'] == 'en' and en['head'] == 'EN' and 'lang=' not in en['url'], 'English restored, ?lang removed', json.dumps(en))

        # splash replay button is gone from Settings; ?splash=1 still forces the intro
        rp = await page.evaluate("() => ({replay: !!document.querySelector('#replay-splash')})")
        check(not rp['replay'], 'no splash replay button in Settings', json.dumps(rp))
        await page.goto(BASE + '?splash=1', wait_until='domcontentloaded')
        await page.wait_for_function('window.__GDS_READY__ === true', timeout=8000)
        await page.wait_for_timeout(260)
        rp = await page.evaluate("() => ({hidden: document.getElementById('splash').hidden, line: document.getElementById('splash-line').innerText})")
        check(not rp['hidden'], '?splash=1 still shows the overlay immediately', json.dumps(rp, ensure_ascii=False))
        await page.wait_for_timeout(1500)
        rp2 = await page.evaluate("() => ({hidden: document.getElementById('splash').hidden, cookie: document.cookie})")
        check(rp2['hidden'] and 'gds_seen_splash=1' in rp2['cookie'], 'forced splash auto-closes at 1.2s', json.dumps(rp2))

        # ══ F. PERSISTENCE / PLAN EMPTY STATE (fresh context) ═══════════════
        print('F. FRESH VISITOR — empty My Plan before saving')
        ctx3 = await new_ctx(browser)
        p3 = await ctx3.new_page()
        p3.on('console', lambda m: errors.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
        p3.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
        await p3.goto(BASE, wait_until='domcontentloaded')
        await p3.wait_for_function('window.__GDS_READY__ === true', timeout=8000)
        await p3.wait_for_timeout(250)
        await tab(p3, 'plan')
        e0 = await p3.evaluate('''() => ({empty: !document.getElementById('plan-empty').hidden, list: document.querySelectorAll('#plan-list .step').length,
            ctaHidden: document.getElementById('plan-cta').hidden, tabLabel: document.querySelector('#tab-plan span').innerText})''')
        check(e0['empty'] and e0['list'] == 0 and e0['ctaHidden'], 'fresh visitor sees the My Plan empty state until saved', json.dumps(e0))
        await p3.screenshot(path=f'{OUT}/v6-plan-empty-390.png')
        await p3.click('#plan-go-home')
        await p3.wait_for_timeout(250)
        await p3.click('#save-plan')
        await p3.wait_for_timeout(300)
        # reload: plan persists
        await p3.reload(wait_until='domcontentloaded')
        await p3.wait_for_function('window.__GDS_READY__ === true', timeout=8000)
        await p3.wait_for_timeout(250)
        await tab(p3, 'plan')
        pr = await p3.evaluate("() => ({steps: document.querySelectorAll('#plan-list .step').length, empty: !document.getElementById('plan-empty').hidden})")
        check(pr['steps'] == 3 and not pr['empty'], 'saved plan persists across reload (localStorage gds.v6)', json.dumps(pr))
        await ctx3.close()

        # ══ G. iOS-style 390 header fit on every language ══════════════════
        print('G. header fit + console errors')
        for lang in ['en', 'ko', 'zh', 'ja']:
            await page.click('#lang-btn')
            await page.wait_for_selector('#lang-menu:not([hidden])')
            await page.click(f'.lang-opt[data-lang="{lang}"]')
            await page.wait_for_timeout(300)
            hf = await page.evaluate('''() => { const b = document.getElementById('brand-btn').getBoundingClientRect(); const l = document.getElementById('lang-btn').getBoundingClientRect();
                const g = document.querySelector('.head-link').getBoundingClientRect(); return {brandRight: b.right, langLeft: l.left, langRight: l.right, guidesRight: g.right, iw: window.innerWidth, sw: document.documentElement.scrollWidth}; }''')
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
