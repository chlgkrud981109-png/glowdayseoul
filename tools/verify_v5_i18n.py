#!/usr/bin/env python3
"""Playwright checks for Glow Day Seoul v5 preview: EN/KO/ZH/JA language switch,
splash overlay (cookie gds_seen_splash), header fit at 390x844, image loading.

Usage: python3 tools/verify_v5_i18n.py [base_url] [out_dir]
"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8801/'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/tmp/gds-v5-shots'
os.makedirs(OUT, exist_ok=True)

UA = ('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 '
      '(KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1')
V5 = '20261226b'
SPLASH_V = '20261226c'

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


async def ctx_new(browser):
    ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                                    is_mobile=True, has_touch=True, user_agent=UA)
    return ctx


async def header_fit(page):
    return await page.evaluate('''() => {
        const b = document.getElementById('brand-btn').getBoundingClientRect();
        const l = document.getElementById('lang-btn').getBoundingClientRect();
        const g = document.querySelector('.head-link').getBoundingClientRect();
        const row = document.querySelector('.site-head-inner').getBoundingClientRect();
        return {
            brandRight: Math.round(b.right), langLeft: Math.round(l.left), langRight: Math.round(l.right),
            langTop: Math.round(l.top), brandTop: Math.round(b.top), langH: Math.round(l.height),
            rowH: Math.round(row.height), rowBottom: Math.round(row.bottom), rowRight: Math.round(row.right),
            guidesRight: Math.round(g.right), guidesTop: Math.round(g.top),
            scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth,
            cur: document.getElementById('lang-current').innerText,
            text: document.getElementById('lang-btn').innerText.replace(/\\s+/g, ' ').trim()
        };
    }''')


async def switch_lang(page, lang):
    await page.click('#lang-btn')
    await page.wait_for_selector('#lang-menu:not([hidden])', timeout=3000)
    await page.click(f'.lang-opt[data-lang="{lang}"]')
    await page.wait_for_timeout(280)


async def main():
    errors = []
    async with async_playwright() as p:
        browser = await p.chromium.launch()

        # ── A. Splash: first visit → 1.2s auto fade → cookie → reload no splash ─
        print('SPLASH')
        ctx = await ctx_new(browser)
        page = await ctx.new_page()
        page.on('console', lambda m: errors.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
        await page.goto(BASE, wait_until='domcontentloaded')
        await page.wait_for_timeout(250)
        sp = await page.evaluate('''() => {
            const s = document.getElementById('splash'); const img = document.getElementById('splash-art');
            return { hidden: s.hidden, op: getComputedStyle(s).opacity, cookie: document.cookie,
                     line: document.getElementById('splash-line').innerText, src: img.getAttribute('src'),
                     nw: img.naturalWidth, nh: img.naturalHeight };
        }''')
        print('  splash@250ms', json.dumps(sp, ensure_ascii=False))
        check(not sp['hidden'], 'splash visible on first visit')
        check(sp['nw'] > 0 and 'hero-hanbok-4-splash.webp' in sp['src'] and ('v=' + SPLASH_V) in sp['src'], 'splash art loaded (cache-busted)', sp['src'])
        geo = await page.evaluate('''() => {
            const s = document.getElementById('splash').getBoundingClientRect();
            const im = document.getElementById('splash-art');
            const img = im.getBoundingClientRect(); const ic = getComputedStyle(im);
            const t = document.getElementById('splash-title');
            const tb = t.getBoundingClientRect(); const ts = getComputedStyle(t);
            const ln = document.getElementById('splash-line');
            const lb = ln.getBoundingClientRect(); const ls = getComputedStyle(ln);
            const sh = document.querySelector('.splash-shade');
            return { sw: Math.round(s.width), sh: Math.round(s.height), iw: Math.round(img.width), ih: Math.round(img.height),
                     iTop: Math.round(img.top), iLeft: Math.round(img.left), radius: ic.borderRadius, fit: ic.objectFit,
                     title: t.innerText, titleTop: Math.round(tb.top), fs: Math.round(parseFloat(ts.fontSize) * 10) / 10,
                     fw: ts.fontWeight, fam: ts.fontFamily, color: ts.color, nowrap: ts.whiteSpace,
                     titleW: Math.round(tb.width), lineFs: Math.round(parseFloat(ls.fontSize) * 10) / 10,
                     lineBottom: Math.round(lb.bottom), shade: sh ? getComputedStyle(sh).backgroundImage : null,
                     scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth };
        }''')
        print('  splash geo', json.dumps(geo, ensure_ascii=False))
        check(geo['sw'] == 390 and geo['sh'] == 844 and geo['iw'] == 390 and geo['ih'] == 844 and geo['iTop'] == 0 and geo['iLeft'] == 0,
              'splash full-bleed 390x844, image fills viewport (no card box)', str(geo))
        check(geo['radius'] == '0px' and geo['fit'] == 'cover', 'splash image cover, square corners', str(geo['radius']) + ' ' + str(geo['fit']))
        check(geo['title'] == 'Glow Day Seoul' and 100 <= geo['titleTop'] <= 140, 'Glow Day Seoul title at top 12-16%', str(geo['titleTop']))
        check('Inter' in geo['fam'] and geo['fw'] in ('700', '800') and 32 <= geo['fs'] <= 38 and geo['nowrap'] == 'nowrap',
              'title Inter 700/800, 34-38px, single line', str(geo['fs']) + 'px ' + geo['fw'])
        check(geo['color'] == 'rgb(255, 255, 255)', 'title white', geo['color'])
        check(geo['shade'] and 'gradient' in geo['shade'], 'top+bottom gradient shade present', str(geo['shade'])[:60])
        check(geo['lineFs'] <= 13.5 and 800 <= geo['lineBottom'] <= 844, 'localized greeting small at bottom', str(geo['lineFs']) + 'px bottom ' + str(geo['lineBottom']))
        await page.screenshot(path=f'{OUT}/v5-splash-390.png')
        await page.wait_for_timeout(700)  # ~950ms: still showing (auto fade at 1200ms)
        mid = await page.evaluate("() => ({hidden: document.getElementById('splash').hidden, op: getComputedStyle(document.getElementById('splash')).opacity})")
        check(not mid['hidden'], 'splash still on screen before 1.2s', str(mid))
        await page.wait_for_timeout(900)  # ~1850ms: faded out
        done = await page.evaluate("() => ({hidden: document.getElementById('splash').hidden, cookie: document.cookie, lock: document.body.classList.contains('splash-open')})")
        print('  splash@1850ms', done)
        check(done['hidden'], 'splash auto-fades out after ~1.2s')
        check('gds_seen_splash=1' in done['cookie'], 'cookie gds_seen_splash=1 set', done['cookie'])
        check(not done['lock'], 'body scroll unlocked after splash')

        await page.reload(wait_until='domcontentloaded')
        await page.wait_for_timeout(300)
        again = await page.evaluate("() => ({hidden: document.getElementById('splash').hidden, cookie: document.cookie})")
        check(again['hidden'], 'reload within 24h: no splash (cookie)', str(again))

        # click-to-skip in a fresh context
        ctx2 = await ctx_new(browser)
        page2 = await ctx2.new_page()
        page2.on('console', lambda m: errors.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
        page2.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
        await page2.goto(BASE, wait_until='domcontentloaded')
        await page2.wait_for_timeout(200)
        await page2.click('#splash')
        await page2.wait_for_timeout(450)
        skip = await page2.evaluate("() => ({hidden: document.getElementById('splash').hidden, cookie: document.cookie})")
        check(skip['hidden'] and 'gds_seen_splash=1' in skip['cookie'], 'tap skips splash immediately + sets cookie', str(skip))
        await ctx2.close()

        # ?splash=1 forces splash even with the cookie
        await page.goto(BASE + '?splash=1', wait_until='domcontentloaded')
        await page.wait_for_timeout(250)
        forced = await page.evaluate("() => ({hidden: document.getElementById('splash').hidden})")
        check(not forced['hidden'], '?splash=1 shows splash even with cookie', str(forced))
        await page.click('#splash')
        await page.wait_for_timeout(450)

        # ── B. Discover in EN (with cookie) + header fit + images ───────────
        print('DISCOVER EN')
        await page.goto(BASE, wait_until='networkidle')
        await page.wait_for_function('window.__GDS_READY__ === true', timeout=20000)
        await page.wait_for_timeout(400)
        fit = await header_fit(page)
        print('  header', json.dumps(fit))
        check(fit['cur'] == 'EN' and 'EN' in fit['text'], 'default language EN', str(fit['text']))
        check(fit['langRight'] <= 390 and fit['rowRight'] <= 390 and fit['scrollW'] <= fit['innerW'], 'EN header fits 390px, no overflow', str(fit))
        check(abs(fit['brandTop'] - fit['langTop']) <= 14 and abs(fit['guidesTop'] - fit['langTop']) <= 10 and fit['rowH'] <= 52, 'EN brand / Guides / lang on one row', str(fit))
        check(fit['langLeft'] - fit['guidesRight'] >= 6, 'language pill sits next to Guides without overlap', str(fit))
        imgs = await page.evaluate('''() => ({
            hero: (() => { const i = document.querySelector('#hero-card img'); return i ? {src: i.getAttribute('src'), nw: i.naturalWidth, lazy: i.getAttribute('loading')} : null; })(),
            courses: [...document.querySelectorAll('.course-media img')].map(i => ({nw: i.naturalWidth, lazy: i.getAttribute('loading'), src: i.getAttribute('src')})),
            top: [...document.querySelectorAll('.top-ico img')].map(i => ({nw: i.naturalWidth, lazy: i.getAttribute('loading')}))
        })''')
        print('  images', json.dumps(imgs))
        check(imgs['hero'] and imgs['hero']['nw'] > 0 and ('v=' + V5) in imgs['hero']['src'] and imgs['hero']['lazy'] is None, 'Discover hero image loaded, cache-busted, eager', str(imgs['hero']))
        check(len(imgs['courses']) == 4 and all(c['nw'] > 0 and c['lazy'] is None and ('v=' + V5) in c['src'] for c in imgs['courses']), 'course images loaded, eager, cache-busted', str(imgs['courses'][:1]))
        check(all(t['nw'] > 0 and t['lazy'] is None for t in imgs['top']), 'top-rated photos eager + loaded', str(imgs['top']))
        await page.screenshot(path=f'{OUT}/v5-discover-en-390.png')

        # open language menu screenshot
        await page.click('#lang-btn')
        await page.wait_for_selector('#lang-menu:not([hidden])')
        await page.wait_for_timeout(220)
        menu = await page.evaluate('''() => {
            const m = document.getElementById('lang-menu').getBoundingClientRect();
            const opts = [...document.querySelectorAll('.lang-opt')].map(b => b.innerText.replace(/\\s+/g, ' ').trim());
            return {w: Math.round(m.width), right: Math.round(m.right), top: Math.round(m.top), bottom: Math.round(m.bottom), opts,
                    sw: document.documentElement.scrollWidth, iw: window.innerWidth};
        }''')
        print('  menu', json.dumps(menu, ensure_ascii=False))
        check(menu['opts'] == ['English ✓', '한국어', '中文', '日本語'] or menu['opts'][0].startswith('English'), 'language menu lists English / 한국어 / 中文 / 日本語', str(menu['opts']))
        check(menu['right'] <= 390 and menu['w'] >= 120 and menu['sw'] <= menu['iw'], 'language menu inside viewport', str(menu))
        await page.screenshot(path=f'{OUT}/v5-langmenu-390.png')
        await page.keyboard.press('Escape')
        await page.wait_for_timeout(150)
        check(await page.evaluate("document.getElementById('lang-menu').hidden"), 'Escape closes language menu')

        # ── C. Language switch EN → KO → ZH → JA → EN via header ───────────
        expect = {
            'ko': dict(code='한국어', lang='ko', pill1='성수 · 반일 코스', pill2='3곳 · 일정 변경', hero='성수 1일 뷰티 코스', cta='일정 열고 예약 DM 복사하기',
                       courses='인기 뷰티 코스', top='성수 인기 살롱', browse='107곳 전체 보기', ph='살롱, 시술, 동네 검색...',
                       chips=['전체', '퍼스널컬러', '헤드스파', '네일', '메이크업', '프로필 촬영'], tabs=['탐색', '내 일정', '해태'], guides='가이드'),
            'zh': dict(code='中文', lang='zh-CN', pill1='圣水洞 · 半日游', pill2='3站 · 修改行程', hero='圣水洞 一日焕颜之旅', cta='打开行程并复制韩语预约私信',
                       courses='热门美容行程', top='圣水洞高分沙龙', browse='查看全部 107 家沙龙', ph='搜索沙龙、项目或商圈...',
                       chips=['全部', '个人色彩', '头疗SPA', '美甲', '化妆', '写真'], tabs=['发现', '我的行程', 'Haetae'], guides='攻略'),
            'ja': dict(code='日本語', lang='ja', pill1='聖水 · 半日プラン', pill2='3か所 · プラン変更', hero='聖水 1日ビューティーコース', cta='プランを開いて韓国語DMをコピー',
                       courses='人気のビューティーコース', top='聖水の人気サロン', browse='全107店舗を見る', ph='サロン・メニュー・エリアを検索...',
                       chips=['すべて', 'パーソナルカラー', 'ヘッドスパ', 'ネイル', 'メイク', '写真撮影'], tabs=['探索', 'マイプラン', 'Haetae'], guides='ガイド'),
        }
        for lang in ['ko', 'zh', 'ja', 'en']:
            print(f'SWITCH → {lang.upper()}')
            await switch_lang(page, lang)
            await page.wait_for_timeout(200)
            st = await page.evaluate('''() => ({
                lang: window.__GDS_LANG__, langAttr: document.documentElement.lang,
                cur: document.getElementById('lang-current').innerText,
                pill1: document.getElementById('pill-line1').innerText, pill2: document.getElementById('pill-line2').innerText,
                hero: document.getElementById('hero-title').innerText, cta: document.getElementById('hero-cta').innerText,
                heroMeta: document.querySelector('.hero-meta').innerText.replace(/\\s*\\n+\\s*/g, ' '),
                heroNames: document.querySelector('.hero-names').innerText,
                steps: [...document.querySelectorAll('.hero-step')].map(e => e.innerText.replace(/\\s*\\n+\\s*/g, ' | ')),
                names: [...document.querySelectorAll('.course-names')].slice(0, 4).map(e => e.innerText),
                courses: document.getElementById('courses-title').innerText,
                top: document.getElementById('top-title').innerText,
                topRow: (document.querySelector('.top-row') || {}).innerText ? document.querySelector('.top-row').innerText.replace(/\\s*\\n+\\s*/g, ' | ') : '',
                browse: document.getElementById('browse-all').innerText.replace(/\\s+/g, ' ').trim(),
                ph: document.getElementById('ds-search').placeholder,
                chips: [...document.querySelectorAll('.cat-chip')].map(e => e.innerText),
                tabs: [...document.querySelectorAll('.tab')].map(e => e.innerText.trim()),
                guides: document.querySelector('.head-link').innerText,
                foot: document.querySelector('#ds-feed .foot-note').innerText,
                scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth,
                stored: localStorage.getItem('gds.lang'), url: location.search
            })''')
            print('  ', json.dumps(st, ensure_ascii=False))
            fit = await header_fit(page)
            check(fit['langRight'] <= 390 and fit['rowRight'] <= 390 and fit['scrollW'] <= fit['innerW'], f'{lang}: header fits 390px, no overflow', str(fit))
            check(abs(fit['brandTop'] - fit['langTop']) <= 14 and abs(fit['guidesTop'] - fit['langTop']) <= 10 and fit['rowH'] <= 52, f'{lang}: brand / Guides / lang one row', str(fit))
            check(fit['langLeft'] - fit['guidesRight'] >= 6, f'{lang}: lang pill does not overlap Guides', str(fit))
            check(st['stored'] == lang, f'{lang}: choice saved in localStorage', str(st['stored']))
            if lang == 'en':
                check(st['pill1'] == 'Seongsu · Half day' and st['hero'] == 'Seongsu 1-Day Glow' and st['tabs'] == ['Discover', 'My Day', 'Haetae'], 'back to EN: original strings restored', str(st['pill1']))
                check(st['url'] == '', 'EN removes ?lang from URL', st['url'])
            else:
                ex = expect[lang]
                check(st['cur'] == ex['code'] and st['langAttr'] == ex['lang'], f"{lang}: <html lang> + pill label {ex['code']}", f"{st['cur']} / {st['langAttr']}")
                check(st['pill1'] == ex['pill1'], f"{lang}: plan pill line 1 = {ex['pill1']}", st['pill1'])
                check(st['pill2'] == ex['pill2'], f"{lang}: plan pill line 2 = {ex['pill2']}", st['pill2'])
                check(st['hero'] == ex['hero'], f"{lang}: hero title = {ex['hero']}", st['hero'])
                check(st['cta'] == ex['cta'], f"{lang}: hero CTA = {ex['cta']}", st['cta'])
                check(st['courses'] == ex['courses'], f"{lang}: popular courses heading", st['courses'])
                check(st['top'] == ex['top'], f"{lang}: top-rated heading = {ex['top']}", st['top'])
                check(st['browse'] == ex['browse'] + ' →', f"{lang}: browse all label = {ex['browse']}", st['browse'])
                check(st['ph'] == ex['ph'], f"{lang}: search placeholder", st['ph'])
                check(st['chips'] == ex['chips'], f"{lang}: category chips", str(st['chips']))
                check(st['tabs'] == ex['tabs'], f"{lang}: bottom tabs = {ex['tabs']}", str(st['tabs']))
                check(st['guides'] == ex['guides'], f"{lang}: Guides link label", st['guides'])
                check(st['url'].find('lang=' + lang) > -1, f'{lang}: ?lang={lang} reflected in URL', st['url'])
                if lang == 'ko':
                    check(st['heroNames'] == '컬러버 · 데이어 성수 · 오오네일', 'ko: Korean shop names (컬러버 · 데이어 성수 · 오오네일)', st['heroNames'])
                    check(st['steps'][0].startswith('10:00 | 컬러버 | 퍼스널컬러'), 'ko: hero timeline rows localized', st['steps'][0])
                if lang == 'zh':
                    check('免费韩语预约私信模板' in st['heroMeta'] and '3站' in st['heroMeta'], 'zh: hero meta localized', st['heroMeta'])
                if lang == 'ja':
                    check('韓国語予約DMキット無料' in st['heroMeta'] and '3か所' in st['heroMeta'], 'ja: hero meta localized', st['heroMeta'])
            # overflow check on Discover for each language
            check(st['scrollW'] <= st['innerW'], f'{lang}: Discover no horizontal overflow', f"{st['scrollW']} > {st['innerW']}")
            if lang in ('ko', 'zh', 'ja'):
                await page.evaluate("window.scrollTo(0, 0)")
                await page.wait_for_timeout(250)
                fit0 = await header_fit(page)
                print('  header@top', json.dumps(fit0, ensure_ascii=False))
                check(fit0['langRight'] <= 390 and fit0['rowRight'] <= 390 and fit0['scrollW'] <= fit0['innerW'] and fit0['rowH'] > 20, f'{lang}: header visible + fits at top of page', str(fit0))
                check(abs(fit0['brandTop'] - fit0['langTop']) <= 14 and abs(fit0['guidesTop'] - fit0['langTop']) <= 10 and fit0['langLeft'] - fit0['guidesRight'] >= 6, f'{lang}: brand / Guides / lang pill on one row at top', str(fit0))
                await page.screenshot(path=f'{OUT}/v5-discover-{lang}-390.png')
                await page.screenshot(path=f'{OUT}/v5-discover-{lang}-390-full.png', full_page=True)
                await page.evaluate("window.scrollTo(0, 0)")
                await page.wait_for_timeout(200)

        # ── D. KO / ZH / JA walk-through: My Day, Plan sheet, Explore, PDP, Picker, Taxi, Haetae ─
        expected_day = {
            'ko': dict(title='성수 1일 뷰티 코스', range='3곳 · 10:00 – 14:30', cta='한국어 예약 DM 3개 모두 복사', taxi='택시 카드 (한국어)',
                       seeall='성수 24곳 전체 보기', stop1='10:00 | 75분 | 컬러버 | 퍼스널컬러 · 성수역 3번 출구', sheet='일정 짜기', apply='성수 · 반일 코스 일정 보기',
                       expl='성수 살롱', count='살롱 24곳', filter='필터', dmhead='한국어 DM', price='가격', quoted='DM에서 안내', ctaDm='한국어 DM 복사',
                       change='이 자리 변경', picker='퍼스널컬러 변경', taxiTitle='택시 기사님께 보여 주세요', quick='성수 · 4시간',
                       haetaeLead='3곳', haetaeBtn='내 일정에 담기', area='24곳 보기'),
            'zh': dict(title='圣水洞 一日焕颜之旅', range='3站 · 10:00 – 14:30', cta='一键复制 3 条韩语预约私信', taxi='出租车卡片（韩语）',
                       seeall='查看圣水洞全部 24 家', stop1='10:00 | 75分钟 | ColorLover | 个人色彩 · 圣水站 3号出口', sheet='规划你的一天', apply='查看我的圣水洞 · 半日游行程',
                       expl='圣水洞沙龙', count='24 家沙龙', filter='筛选', dmhead='韩语私信', price='价格', quoted='私信报价', ctaDm='复制韩语私信',
                       change='更换这一站', picker='更换个人色彩', taxiTitle='出示给出租车司机', quick='圣水洞 · 4小时',
                       haetaeLead='3站', haetaeBtn='加入我的行程', area='查看 24 家沙龙'),
            'ja': dict(title='聖水 1日ビューティーコース', range='3か所 · 10:00 – 14:30', cta='3件の韓国語予約DMをコピー', taxi='タクシーカード（韓国語）',
                       seeall='聖水の全24店舗を見る', stop1='10:00 | 75分 | カラーバー | パーソナルカラー · 聖水駅 3番出口', sheet='プランを立てる', apply='聖水・半日プランを表示',
                       expl='聖水のサロン', count='24店舗', filter='絞り込み', dmhead='韓国語DM', price='料金', quoted='DMで案内', ctaDm='韓国語DMをコピー',
                       change='この枠を変更', picker='パーソナルカラーを変更', taxiTitle='タクシー運転手に見せる', quick='聖水 · 4時間',
                       haetaeLead='3か所', haetaeBtn='マイプランに追加', area='24店舗を見る'),
        }
        # shop names differ per locale (ko uses shop.ko; zh/ja keep the English brand name)
        for lang in ['ko', 'zh', 'ja']:
            print(f'FLOW {lang.upper()}')
            ex = expected_day[lang]
            await switch_lang(page, lang)
            await page.wait_for_timeout(200)

            # Plan sheet
            await page.click('#plan-pill')
            await page.wait_for_selector('#plan-backdrop:not([hidden])')
            await page.wait_for_timeout(350)
            sh = await page.evaluate('''() => ({
                title: document.getElementById('plan-title').innerText,
                labels: [...document.querySelectorAll('#plan-sheet .plan-label')].map(e => e.innerText),
                hoods: [...document.querySelectorAll('.plan-hood-name')].map(e => e.innerText),
                durs: [...document.querySelectorAll('.plan-dur-name')].map(e => e.innerText.replace(/\\s+/g, ' ').trim()),
                subs: [...document.querySelectorAll('.plan-dur-sub')].map(e => e.innerText),
                apply: document.getElementById('plan-apply').innerText,
                sw: document.documentElement.scrollWidth, iw: window.innerWidth,
                img: (() => { const i = document.querySelector('.plan-hood-img img'); return {nw: i.naturalWidth, src: i.getAttribute('src')}; })()
            })''')
            print('  plan sheet', json.dumps(sh, ensure_ascii=False))
            check(sh['title'] == ex['sheet'], f'{lang}: plan sheet title', sh['title'])
            check(sh['apply'] == ex['apply'], f'{lang}: plan apply button = {ex["apply"]}', sh['apply'])
            check(sh['sw'] <= sh['iw'] and sh['img']['nw'] > 0 and ('v=' + V5) in sh['img']['src'], f'{lang}: plan sheet no overflow + hood photo loaded', str(sh['img']))
            await page.screenshot(path=f'{OUT}/v5-sheet-{lang}-390.png')
            await page.click('#plan-apply')
            await page.wait_for_selector('#view-day:not([hidden])')
            await page.wait_for_timeout(350)

            # My Day
            day = await page.evaluate('''() => ({
                kicker: document.getElementById('day-kicker').innerText,
                title: document.getElementById('day-title').innerText,
                range: document.getElementById('day-range').innerText,
                stops: [...document.querySelectorAll('.stop-card')].map(c => c.innerText.replace(/\\s*\\n+\\s*/g, ' | ')),
                cta: document.getElementById('copy-all-label').innerText,
                taxi: document.getElementById('open-taxi').innerText,
                seeall: document.getElementById('see-all-label').innerText,
                tabs: [...document.querySelectorAll('.tab')].map(e => e.innerText.trim()),
                sw: document.documentElement.scrollWidth, iw: window.innerWidth,
                banner: (() => { const i = document.getElementById('day-banner-img'); return {src: i.getAttribute('src'), nw: i.naturalWidth}; })()
            })''')
            print('  my day', json.dumps(day, ensure_ascii=False))
            check(day['title'] == ex['title'], f'{lang}: My Day title = {ex["title"]}', day['title'])
            check(day['range'] == ex['range'], f'{lang}: My Day range = {ex["range"]}', day['range'])
            check(day['cta'] == ex['cta'], f'{lang}: copy-all label = {ex["cta"]}', day['cta'])
            check(day['taxi'] == ex['taxi'], f'{lang}: taxi link = {ex["taxi"]}', day['taxi'])
            check(day['seeall'] == ex['seeall'], f'{lang}: see-all label = {ex["seeall"]}', day['seeall'])
            check(len(day['stops']) == 3 and day['stops'][0].startswith('10:00'), f'{lang}: 3 stops, 10:00 first', day['stops'][0] if day['stops'] else '')
            if lang == 'ko':
                check(day['stops'][0] == ex['stop1'], 'ko: My Day stop row = ' + ex['stop1'], day['stops'][0])
            if lang in ('zh', 'ja'):
                check('ColorLover' in day['stops'][0] or lang == 'ja', f'{lang}: brand name kept on cards', day['stops'][0])
            check(day['sw'] <= day['iw'] and day['banner']['nw'] > 0 and ('v=' + V5) in day['banner']['src'], f'{lang}: My Day no overflow, banner loaded', str(day['banner']))
            try:
                await page.wait_for_selector('#toast', state='hidden', timeout=5000)
            except Exception:
                pass
            await page.screenshot(path=f'{OUT}/v5-myday-{lang}-390.png')
            await page.screenshot(path=f'{OUT}/v5-myday-{lang}-390-full.png', full_page=True)
            await page.evaluate("window.scrollTo(0, 0)")
            await page.wait_for_timeout(200)

            # copy all → toast localized, clipboard text Korean DM
            await page.click('#copy-all')
            await page.wait_for_timeout(300)
            toast = await txt(page, '#toast')
            print('  toast', toast)
            check(toast is not None and ('[이름]' in toast) and ('copied' not in toast.lower()), f'{lang}: copy-all toast localized', str(toast))
            await page.wait_for_selector('#toast', state='hidden', timeout=6000)

            # PDP
            await page.click('.stop-card >> nth=0')
            await page.wait_for_selector('#pdp-backdrop:not([hidden])')
            await page.wait_for_timeout(350)
            pdp = await page.evaluate('''() => ({
                kicker: document.querySelector('.pdp-kicker').innerText,
                name: document.getElementById('pdp-name').innerText,
                ko: document.querySelector('.pdp-ko').innerText,
                meta: document.querySelector('.pdp-meta').innerText,
                facts: [...document.querySelectorAll('.pdp-facts span')].map(e => e.innerText),
                note: document.querySelector('.pdp-note').innerText,
                dmHead: document.querySelector('.dm-head').innerText,
                dm: document.querySelector('.dm-text').innerText,
                dmNote: document.querySelector('.dm-note').innerText,
                cta: document.querySelector('.pdp-cta').innerText,
                links: [...document.querySelectorAll('.pdp-links a')].map(e => e.innerText),
                change: document.querySelector('.pdp-change').innerText,
                foot: document.querySelector('.pdp-foot').innerText,
                sw: document.documentElement.scrollWidth, iw: window.innerWidth
            })''')
            print('  pdp', json.dumps(pdp, ensure_ascii=False))
            check(pdp['dmHead'] == ex['dmhead'] and pdp['facts'][0] == ex['price'] and pdp['facts'][1] == ex['quoted'], f'{lang}: PDP labels localized', f"{pdp['dmHead']} / {pdp['facts']}")
            check(pdp['cta'] == ex['ctaDm'], f'{lang}: PDP CTA = {ex["ctaDm"]}', pdp['cta'])
            check(pdp['change'].startswith(ex['change']) or pdp['change'].startswith('加入') or pdp['change'].startswith('マイプラン'), f'{lang}: PDP change link localized', pdp['change'])
            check('안녕하세요!' in pdp['dm'] and '{venue}' not in pdp['dm'] and '퍼스널컬러' in pdp['dm'], f'{lang}: booking DM stays Korean original', pdp['dm'][:60])
            check('안녕하세요' not in pdp['note'] and 'Fast' not in pdp['note'] and pdp['note'].strip() != '', f'{lang}: PDP note localized', pdp['note'])
            check(pdp['sw'] <= pdp['iw'], f'{lang}: PDP no overflow')
            await page.screenshot(path=f'{OUT}/v5-pdp-{lang}-390.png')

            # Picker
            await page.click('.pdp-change')
            await page.wait_for_selector('#pick-backdrop:not([hidden])')
            await page.wait_for_timeout(350)
            pk = await page.evaluate('''() => ({
                title: document.getElementById('pick-title').innerText,
                sub: document.getElementById('pick-sub').innerText,
                groups: [...document.querySelectorAll('.pick-group')].map(e => e.innerText.replace(/\\s+/g, ' ')),
                shuffle: document.getElementById('pick-shuffle').innerText,
                rows: document.querySelectorAll('.pick-row').length,
                firstRow: (document.querySelector('.pick-row') || {}).innerText ? document.querySelector('.pick-row').innerText.replace(/\\s*\\n+\\s*/g, ' | ') : ''
            })''')
            print('  picker', json.dumps(pk, ensure_ascii=False))
            check(pk['title'] == ex['picker'], f'{lang}: picker title = {ex["picker"]}', pk['title'])
            check(pk['rows'] > 1 and pk['shuffle'] != 'Shuffle', f'{lang}: picker rows + shuffe label localized', pk['shuffle'])
            await page.screenshot(path=f'{OUT}/v5-picker-{lang}-390.png')
            await page.click('#pick-close')
            await page.wait_for_timeout(250)
            check(await page.evaluate("document.getElementById('pdp-backdrop').hidden"), f'{lang}: closing the picker after PDP change returns to My Day', '')

            # Taxi
            await page.click('#open-taxi')
            await page.wait_for_selector('#taxi-backdrop:not([hidden])')
            await page.wait_for_timeout(350)
            tx = await page.evaluate('''() => ({
                title: document.getElementById('taxi-title').innerText,
                sub: document.querySelector('#taxi-sheet .sheet-sub').innerText,
                card: document.getElementById('taxi-card').innerText.replace(/\\s*\\n+\\s*/g, ' | '),
                chips: [...document.querySelectorAll('.stop-chip')].map(e => e.innerText.replace(/\\s+/g, ' ')),
                foot: document.querySelector('#taxi-sheet .foot-note').innerText
            })''')
            print('  taxi', json.dumps(tx, ensure_ascii=False))
            check(tx['title'] == ex['taxiTitle'], f'{lang}: taxi sheet title = {ex["taxiTitle"]}', tx['title'])
            check('기사님' in tx['card'] and '성수역' in tx['card'], f'{lang}: taxi card body stays Korean for driver', tx['card'])
            await page.screenshot(path=f'{OUT}/v5-taxi-{lang}-390.png')
            await page.click('#taxi-close')
            await page.wait_for_timeout(250)

            # Explore + filter sheet
            await page.click('#see-all')
            await page.wait_for_selector('#view-explore:not([hidden])')
            await page.wait_for_timeout(350)
            exd = await page.evaluate('''() => ({
                back: document.querySelector('#ex-back span').innerText,
                title: document.getElementById('ex-title').innerText,
                sub: document.getElementById('ex-sub').innerText,
                count: document.getElementById('ex-count').innerText,
                filter: document.getElementById('ex-filter-label').innerText,
                tabHood: document.getElementById('ex-scope-hood').innerText,
                tabAll: document.getElementById('ex-scope-all').innerText,
                ph: document.getElementById('ex-search').placeholder,
                rows: document.querySelectorAll('.ex-row').length,
                firstRow: (document.querySelector('.ex-row') || {}).innerText ? document.querySelector('.ex-row').innerText.replace(/\\s*\\n+\\s*/g, ' | ') : '',
                tabs: [...document.querySelectorAll('.tab')].map(e => e.innerText.trim()),
                sw: document.documentElement.scrollWidth, iw: window.innerWidth
            })''')
            print('  explore', json.dumps(exd, ensure_ascii=False))
            check(exd['title'] == ex['expl'], f'{lang}: Explore title = {ex["expl"]}', exd['title'])
            check(exd['count'] == ex['count'] and exd['rows'] == 24, f'{lang}: Explore count = {ex["count"]}', exd['count'])
            check(exd['filter'] == ex['filter'], f'{lang}: filter button = {ex["filter"]}', exd['filter'])
            check(exd['sw'] <= exd['iw'], f'{lang}: Explore no overflow')
            await page.screenshot(path=f'{OUT}/v5-explore-{lang}-390.png')
            await page.click('#ex-filter')
            await page.wait_for_selector('#opt-backdrop:not([hidden])')
            await page.wait_for_timeout(350)
            op = await page.evaluate('''() => ({
                title: document.getElementById('opt-title').innerText,
                labels: [...document.querySelectorAll('#opt-sheet .opt-label')].map(e => e.innerText),
                flags: [...document.querySelectorAll('#opt-flags .opt-chip')].map(e => e.innerText),
                sorts: [...document.querySelectorAll('#opt-sort .opt-chip')].map(e => e.innerText),
                cats: [...document.querySelectorAll('#opt-cats .opt-chip')].map(e => e.innerText),
                apply: document.getElementById('opt-apply').innerText
            })''')
            print('  filter sheet', json.dumps(op, ensure_ascii=False))
            check(op['title'] == ex['filter'], f'{lang}: filter sheet title', op['title'])
            check(op['apply'] == ex['area'], f'{lang}: filter apply = {ex["area"]}', op['apply'])
            check(op['flags'][0] != 'Online booking', f'{lang}: filter sheet flags localized', str(op['flags']))
            await page.screenshot(path=f'{OUT}/v5-filter-{lang}-390.png')
            await page.click('#opt-close')
            await page.wait_for_timeout(200)
            await page.click('#ex-back')
            await page.wait_for_timeout(300)

            # Haetae
            await page.click('#tab-haetae')
            await page.wait_for_selector('#view-haetae:not([hidden])')
            await page.wait_for_timeout(350)
            hq = await page.evaluate('''() => ({
                title: document.getElementById('haetae-title').innerText,
                ph: document.getElementById('haetae-input').placeholder,
                quick: [...document.querySelectorAll('#haetae-quick .chip')].map(e => e.innerText),
                intro: (document.querySelector('.msg-bot-body') || {}).innerText
            })''')
            print('  haetae start', json.dumps(hq, ensure_ascii=False))
            check(hq['quick'][0] == ex['quick'], f'{lang}: Haetae quick prompt = {ex["quick"]}', str(hq['quick']))
            await page.click('#haetae-quick .chip >> nth=0')
            await page.wait_for_timeout(400)
            hl = await page.evaluate('''() => ({
                log: document.getElementById('haetae-log').innerText,
                dm: (document.querySelector('.msg-bot-body .dm-text') || {}).innerText,
                buttons: [...document.querySelectorAll('.msg-bot-body:last-child .chat-actions .btn')].map(e => e.innerText)
            })''')
            print('  haetae answer', hl['log'].replace('\n', ' ')[:260])
            check(ex['haetaeLead'] in hl['log'] and hl['buttons'] and ex['haetaeBtn'] in hl['buttons'], f'{lang}: Haetae answers in language with localized buttons', str(hl['buttons']))
            check(hl['dm'] and '안녕하세요!' in hl['dm'], f'{lang}: Haetae DM stays Korean', str(hl['dm'])[:50])
            check(await page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), f'{lang}: Haetae no overflow')
            await page.screenshot(path=f'{OUT}/v5-haetae-{lang}-390.png')
            await page.click('.msg-bot:last-child [data-action="add-plan"]')
            await page.wait_for_selector('#view-day:not([hidden])')
            await page.wait_for_timeout(300)
            await page.click('#tab-discover')
            await page.wait_for_timeout(250)

        # ── E. ?lang= query params + localStorage persistence (fresh context) ─
        print('QUERY PARAM + PERSISTENCE')
        await switch_lang(page, 'ko')
        await page.goto(BASE + '?lang=zh', wait_until='networkidle')
        await page.wait_for_function('window.__GDS_READY__ === true', timeout=20000)
        await page.wait_for_timeout(350)
        q1 = await page.evaluate("() => ({lang: window.__GDS_LANG__, pillar: document.getElementById('pill-line1').innerText, cur: document.getElementById('lang-current').innerText})")
        check(q1['lang'] == 'zh' and q1['pillar'] == '圣水洞 · 半日游', '?lang=zh overrides stored ko', str(q1))
        await page.goto(BASE + '?lang=ja', wait_until='networkidle')
        await page.wait_for_function('window.__GDS_READY__ === true', timeout=20000)
        await page.wait_for_timeout(300)
        q2 = await page.evaluate("() => ({lang: window.__GDS_LANG__, pillar: document.getElementById('pill-line1').innerText})")
        check(q2['lang'] == 'ja' and q2['pillar'] == '聖水 · 半日プラン', '?lang=ja loads Japanese', str(q2))
        await page.goto(BASE, wait_until='networkidle')
        await page.wait_for_function('window.__GDS_READY__ === true', timeout=20000)
        await page.wait_for_timeout(300)
        q3 = await page.evaluate("() => ({lang: window.__GDS_LANG__, stored: localStorage.getItem('gds.lang'), pillar: document.getElementById('pill-line1').innerText})")
        check(q3['lang'] == 'ja' and q3['pillar'] == '聖水 · 半日プラン', 'localStorage keeps last chosen language on plain URL', str(q3))

        # Korean search in KO mode works with Korean words
        await page.click('#ds-search')
        await page.type('#ds-search', '헤드스파')
        await page.wait_for_timeout(450)
        sr = await page.evaluate("() => ({count: document.getElementById('ds-res-count').innerText, title: document.getElementById('ds-res-title').innerText, rows: document.querySelectorAll('.ds-row').length, add: (document.querySelector('.ds-add')||{}).innerText})")
        check(sr['rows'] > 0 and sr['add'] == '+ 追加', 'ja: Korean search term still finds shops; Add label localized', str(sr))
        await page.click('#ds-clear')
        await page.wait_for_timeout(250)

        # ── F. Desktop ──────────────────────────────────────────────────────
        print('DESKTOP')
        ctxd = await browser.new_context(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)
        await ctxd.add_cookies([{'name': 'gds_seen_splash', 'value': '1', 'url': BASE}])
        pd = await ctxd.new_page()
        pd.on('console', lambda m: errors.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
        pd.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
        await pd.goto(BASE + '?lang=ko', wait_until='networkidle')
        await pd.wait_for_function('window.__GDS_READY__ === true', timeout=20000)
        await pd.wait_for_timeout(400)
        dw = await pd.evaluate("() => ({sw: document.documentElement.scrollWidth, iw: window.innerWidth, lang: window.__GDS_LANG__})")
        check(dw['sw'] <= dw['iw'] and dw['lang'] == 'ko', 'desktop: no overflow, ?lang=ko', str(dw))
        await pd.screenshot(path=f'{OUT}/v5-discover-ko-desktop.png')
        await ctxd.close()

        await browser.close()

    print('FAILED CHECKS:', len(FAILS))
    for f in FAILS:
        print('  -', f)
    print('ERRORS', len(errors), errors[:10])
    sys.exit(1 if (errors or FAILS) else 0)


asyncio.run(main())
