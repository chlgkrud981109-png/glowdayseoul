#!/usr/bin/env python3
"""Functional + layout verification for the Glow Day Seoul preview v3
(Karrot-clean structure, Glow Day Seoul palette).

Usage:
  python3 tools/verify.py <url> [--shots DIR] [--local] [--skip-360]

Checks on 390x844 and 360x740:
  white surface, 52px sticky top bar with neighbourhood dropdown, horizontal
  category chips (black active / grey inactive), subtle sort + filter row,
  compact character banner with Instrument Serif GLOW DAY SEOUL + first feed
  row above the fold, 84x84 thumbnail feed rows with no action clutter, PDP
  bottom sheet (Korean DM preview, Copy Korean DM, Book/Instagram/Map,
  Add to 1-Day Plan / Change this slot), bottom 4-tab bar, 1-Day 6-stop plan
  with Change picker, Taxi big Korean card + stop switcher, Haetae chat,
  search, empty state, zero overflow/wrapping, zero console errors, tracking.
"""
import json
import pathlib
import re
import sys
import threading

from playwright.sync_api import sync_playwright

ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
URL = ARGS[0] if ARGS else 'http://127.0.0.1:8798/'
SHOTS = None
if '--shots' in sys.argv:
    SHOTS = pathlib.Path(sys.argv[sys.argv.index('--shots') + 1])
    SHOTS.mkdir(parents=True, exist_ok=True)
LOCAL = '--local' in sys.argv
SKIP_360 = '--skip-360' in sys.argv

srv = None
if LOCAL:
    sys.path.insert(0, str(pathlib.Path(__file__).parent))
    import local_server
    srv = local_server.serve(8798)
    threading.Thread(target=srv.serve_forever, daemon=True).start()

RESULTS = []

import math
import urllib.request

API = {}
CAT_LABEL = {
    'all': 'All', 'color': 'Personal Color', 'headspa': 'Head Spa', 'nails': 'Gel Nails',
    'oliveyoung': 'Olive Young', 'makeup': 'Makeup', 'photo': 'Profile Photo'
}
CAT_SEARCH = {
    'color': 'personal color colour analysis palette draping 퍼스널컬러',
    'headspa': 'head spa scalp hair spa 두피 헤드스파',
    'nails': 'gel nails manicure nail 네일',
    'oliveyoung': 'olive young skincare haul sunscreen 올리브영',
    'makeup': 'makeup make-up make up glam 메이크업',
    'photo': 'photo studio portrait profile headshot 사진 촬영'
}
HOOD_SEARCH = {
    'seongsu': 'seongsu 성수',
    'hongdae': 'hongdae yeonnam hongik 홍대 연남',
    'myeongdong': 'myeongdong 명동',
    'gangnam': 'gangnam sinsa apgujeong cheongdam 강남 신사 압구정 청담'
}


def fetch_api():
    req = urllib.request.Request(URL.rstrip('/') + '/api/shops', headers={'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', 'Accept': 'application/json'})
    with urllib.request.urlopen(req, timeout=25) as r:
        return json.loads(r.read().decode('utf-8'))


def shops():
    return API.get('shops', [])


def hood_shops(h):
    return [s for s in shops() if s['hood'] == h]


def rec_score(s):
    return (3 if s.get('popular') else 0) + (2 if s.get('en_ok') else 0) + (1 if s.get('online_booking') else 0) + (1 if s.get('ig') else 0)


def pop_score(s):
    if s.get('rating') is not None and s.get('review_count') is not None:
        return 100000 + s['rating'] * math.log(1 + s['review_count']) * 1000
    if s.get('popular'):
        return 1000 - (s.get('pop_rank') or 99)
    return 0


def sort_popular(lst):
    return sorted(lst, key=lambda s: (-pop_score(s), -rec_score(s), s.get('order', 0)))


def search_hay(s):
    parts = [s.get('name', ''), s.get('ko', ''), s.get('station', ''), s.get('note', ''), s.get('ig') or '',
             CAT_SEARCH.get(s['cat'], ''), HOOD_SEARCH.get(s['hood'], ''),
             'en ok english' if s.get('en_ok') else '',
             'online booking book' if s.get('online_booking') else '',
             'ig dm only dm' if s.get('dm_only') else '']
    return ' '.join(parts).lower()


def search_expected(hood, q):
    tokens = q.lower().split()
    lst = [s for s in shops() if (hood == 'all' or s['hood'] == hood) and all(t in search_hay(s) for t in tokens)]
    return sort_popular(lst)


def ok(name, cond, detail=''):
    RESULTS.append((bool(cond), name, detail))
    print(('PASS ' if cond else 'FAIL ') + name + (('  — ' + str(detail)) if detail else ''))


LAYOUT_JS = r'''
() => {
  const out = {overflow: [], wraps: []};
  if (document.documentElement.scrollWidth > window.innerWidth + 0.5) out.overflow.push('document ' + document.documentElement.scrollWidth + ' > ' + window.innerWidth);
  document.querySelectorAll('.feed-tags, .pdp-actions, .stop-bar, .chat-pick-actions, .chat-dm-actions, .chat-followups').forEach((row) => {
    if (!row.getClientRects().length) return;
    const rr = row.getBoundingClientRect();
    [...row.children].forEach(ch => {
      if (!ch.getClientRects().length) return;
      const r = ch.getBoundingClientRect();
      if (r.right > rr.right + 1 || r.left < rr.left - 1) out.overflow.push('child outside row: ' + (ch.innerText || ch.className).slice(0, 40).replace(/\n/g, ' '));
    });
  });
  const nowrapSel = '.cat-chip, .fchip, .tag, .plan-mini, .btn, .stop-chip, .chat-chip, .tab span, .guides-link, .hood-btn-name, .change-btn, .stop-time, .stop-cat, .stop-dur, .stop-note, .hood-row-name, .hood-row-sub, .pick-name, .pick-meta, .chat-pick-name, .chat-pick-meta, .dm-box-head, .fact-k, .taxi-station, .banner-title, .banner-sub, .day-title, .pdp-cat, .pdp-ko, .pdp-station, .results-count, .tag-plan, .search-cancel';
  document.querySelectorAll(nowrapSel).forEach(el => {
    if (!el.getClientRects().length) return;
    const range = document.createRange();
    range.selectNodeContents(el);
    const rects = [...range.getClientRects()].filter(r => r.width > 0 && r.height > 0);
    const lines = [];
    rects.forEach(r => { if (!lines.some(l => Math.abs(l - r.top) < 4)) lines.push(r.top); });
    if (lines.length > 1) out.wraps.push(el.className + ' :: ' + el.innerText.slice(0, 50).replace(/\n/g, ' / '));
    if (getComputedStyle(el).whiteSpace !== 'nowrap') out.wraps.push('not nowrap: ' + el.className);
  });
  return out;
}
'''


def layout(page, label):
    r = page.evaluate(LAYOUT_JS)
    ok(f'[{label}] no horizontal overflow', not r['overflow'], '; '.join(r['overflow'][:4]))
    ok(f'[{label}] no wrapped nowrap text', not r['wraps'], '; '.join(r['wraps'][:4]))


def visible(page, sel):
    return page.evaluate("(s) => { const el = document.querySelector(s); if (!el) return false; const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none' && el.getClientRects().length > 0; }", sel)


def text(page, sel):
    return page.inner_text(sel)


def main_run(b, w, h, tag):
    ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2,
                        is_mobile=True, has_touch=True, locale='en-US')
    ctx.grant_permissions(['clipboard-read', 'clipboard-write'])
    page = ctx.new_page()
    console_errors = []
    failed_requests = []
    page.on('console', lambda m: console_errors.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: console_errors.append('pageerror: ' + str(e)))
    page.on('requestfailed', lambda r: failed_requests.append(r.url + ' ' + str(r.failure)))

    resp = page.goto(URL, wait_until='networkidle')
    ok(f'[{tag}] HTTP 200 on home', resp.status == 200, resp.status)
    page.wait_for_function('window.__GDS_READY__ === true', timeout=10000)
    page.wait_for_timeout(500)

    # ── surface + top bar ───────────────────────────────────────────────
    geo = page.evaluate("""() => {
      const tb = document.getElementById('topbar').getBoundingClientRect();
      const cs = getComputedStyle(document.body);
      const hood = document.getElementById('hood-btn');
      const hl = document.getElementById('hood-label');
      const gh = document.querySelector('.guides-link').getBoundingClientRect();
      const ghcs = getComputedStyle(document.querySelector('.guides-link'));
      const st = document.getElementById('search-toggle').getBoundingClientRect();
      const fs = (el) => getComputedStyle(el).fontFamily;
      return {
        bg: cs.backgroundColor, topbarTop: tb.top, topbarH: tb.height,
        hoodText: hl.textContent.trim(), hoodFontSize: parseFloat(getComputedStyle(hl).fontSize),
        hoodBtnH: hood.getBoundingClientRect().height,
        guidesHref: document.querySelector('.guides-link').getAttribute('href'),
        guidesWs: ghcs.whiteSpace, guidesH: gh.height, guidesRight: gh.right,
        searchW: st.width, searchH: st.height,
        bannerTitleFont: fs(document.querySelector('.banner-title')),
        banner: (() => { const b = document.querySelector('.welcome-banner').getBoundingClientRect(); const i = document.getElementById('banner-img'); const ir = i.getBoundingClientRect(); return {top: b.top, h: b.height, w: b.width, imgH: ir.height, imgW: ir.width, radius: getComputedStyle(document.querySelector('.welcome-banner')).borderRadius, natW: i.naturalWidth, src: i.currentSrc}; })(),
      };
    }""")
    ok(f'[{tag}] pure white #FFFFFF background', geo['bg'] == 'rgb(255, 255, 255)', geo['bg'])
    ok(f'[{tag}] sticky top bar is 52px at the top', abs(geo['topbarTop']) < 1 and abs(geo['topbarH'] - 52) < 1, (geo['topbarTop'], geo['topbarH']))
    ok(f'[{tag}] top bar left shows "Seongsu" neighbourhood dropdown', geo['hoodText'] == 'Seongsu' and geo['hoodFontSize'] >= 17, (geo['hoodText'], geo['hoodFontSize']))
    ok(f'[{tag}] Guides link pill points to live guides', geo['guidesHref'].startswith('https://glowdayseoul.pages.dev/guides') and geo['guidesWs'] == 'nowrap', geo['guidesHref'])
    ok(f'[{tag}] search icon button ~40px', geo['searchW'] >= 36 and geo['searchH'] >= 36, (geo['searchW'], geo['searchH']))
    ok(f'[{tag}] banner title uses Instrument Serif', 'Instrument Serif' in geo['bannerTitleFont'], geo['bannerTitleFont'])
    ok(f'[{tag}] welcome banner is rounded 16px, image 160-190px tall, loaded from hero-hanbok',
       geo['banner']['radius'] == '16px' and 160 <= geo['banner']['imgH'] <= 190 and geo['banner']['natW'] >= 300 and 'hero-hanbok' in geo['banner']['src'],
       geo['banner'])
    ok(f'[{tag}] banner shows GLOW DAY SEOUL + welcome line',
       'GLOW DAY SEOUL' == text(page, '#banner-title').strip() and 'Welcome! Planning a trip to Korea?' in text(page, '.banner-sub'))

    # ── category chips + filters ────────────────────────────────────────
    chips = page.evaluate("""() => {
      const row = document.getElementById('cat-chips');
      const cs = getComputedStyle(row);
      const els = [...row.querySelectorAll('.cat-chip')];
      return {
        labels: els.map(e => e.textContent.trim()),
        scrollW: row.scrollWidth, clientW: row.clientWidth,
        scrollbar: cs.scrollbarWidth, overflowX: cs.overflowX,
        activeBg: getComputedStyle(els[0]).backgroundColor, activeColor: getComputedStyle(els[0]).color,
        inactiveBg: getComputedStyle(els[1]).backgroundColor, inactiveColor: getComputedStyle(els[1]).color,
        ws: els.map(e => getComputedStyle(e).whiteSpace),
        rowTop: row.getBoundingClientRect().top,
      };
    }""")
    ok(f'[{tag}] category chips: All · Personal Color · Head Spa · Gel Nails · Makeup · Photo',
       chips['labels'] == ['All', 'Personal Color', 'Head Spa', 'Gel Nails', 'Makeup', 'Photo'], chips['labels'])
    ok(f'[{tag}] chips scroll horizontally with hidden scrollbar',
       chips['scrollW'] > chips['clientW'] and chips['scrollbar'] == 'none' and chips['overflowX'] == 'auto' and all(x == 'nowrap' for x in chips['ws']),
       (chips['scrollW'], chips['clientW'], chips['scrollbar']))
    ok(f'[{tag}] active chip is black #212124 with white text', chips['activeBg'] == 'rgb(33, 33, 36)' and chips['activeColor'] == 'rgb(255, 255, 255)', (chips['activeBg'], chips['activeColor']))
    ok(f'[{tag}] inactive chip is #F2F3F6 with #212124 text', chips['inactiveBg'] == 'rgb(242, 243, 246)' and chips['inactiveColor'] == 'rgb(33, 33, 36)', (chips['inactiveBg'], chips['inactiveColor']))
    sort_val = page.input_value('#sort-select')
    sort_label = page.locator('#sort-select option:checked').inner_text()
    fchips = page.locator('#filter-chips .fchip').all_inner_texts()
    ok(f'[{tag}] subtle sort + filter row: Most Popular / Online Booking / English OK',
       sort_val == 'popular' and sort_label == 'Most Popular' and fchips == ['Online Booking', 'English OK'], (sort_val, sort_label, fchips))

    # ── feed rows ───────────────────────────────────────────────────────
    feed = page.evaluate("""() => {
      const rows = [...document.querySelectorAll('#shop-list .feed-row')];
      const first = rows[0].getBoundingClientRect();
      const th = rows[0].querySelector('.thumb').getBoundingClientRect();
      const tcs = getComputedStyle(rows[0].querySelector('.thumb'));
      const itemCs = getComputedStyle(rows[0].closest('.feed-item'));
      return {
        count: rows.length,
        firstTop: first.top, firstBottom: first.bottom,
        thumbW: th.width, thumbH: th.height, thumbRadius: tcs.borderRadius,
        divider: itemCs.borderBottomWidth + ' ' + itemCs.borderBottomStyle + ' ' + itemCs.borderBottomColor,
        buttons: document.querySelectorAll('#shop-list .feed-row .btn').length,
        title: rows[0].querySelector('.feed-title').textContent.trim(),
        titleSize: parseFloat(getComputedStyle(rows[0].querySelector('.feed-title')).fontSize),
        titleWeight: getComputedStyle(rows[0].querySelector('.feed-title')).fontWeight,
        meta: rows[0].querySelector('.feed-meta-line').innerText,
        metaSize: parseFloat(getComputedStyle(rows[0].querySelector('.feed-meta-line')).fontSize),
        metaColor: getComputedStyle(rows[0].querySelector('.feed-meta-line')).color,
        enTags: document.querySelectorAll('#shop-list .tag-en').length,
        bookTags: document.querySelectorAll('#shop-list .tag-book').length,
        dmTags: document.querySelectorAll('#shop-list .tag-ig').length,
        planTags: document.querySelectorAll('#shop-list .tag-plan').length,
        planMinis: document.querySelectorAll('#shop-list .plan-mini').length,
        firstPlan: rows[0].querySelector('.feed-tags').innerText.replace(/\\n/g, ' | '),
        countText: document.getElementById('results-count').textContent.trim(),
      };
    }""")
    tabbar_h = page.evaluate("() => document.getElementById('tabbar').getBoundingClientRect().height")
    n_se = len(hood_shops('seongsu'))
    se_en = sum(1 for s in hood_shops('seongsu') if s.get('en_ok'))
    se_book = sum(1 for s in hood_shops('seongsu') if s.get('online_booking'))
    se_dm = sum(1 for s in hood_shops('seongsu') if s.get('dm_only'))
    n_all = len(shops())
    ok(f'[{tag}] Seongsu feed shows all {n_se} rows from /api/shops', feed['count'] == n_se and feed['countText'] == f'{n_se} salons in Seongsu', (feed['count'], feed['countText'], n_se))
    ok(f'[{tag}] first feed row is above the fold (visible below the banner)',
       feed['firstTop'] > geo['banner']['top'] + geo['banner']['h'] - 2 and feed['firstTop'] < h - tabbar_h - 60, (feed['firstTop'], h, tabbar_h))
    ok(f'[{tag}] 84×84 rounded 12px left thumbnail', abs(feed['thumbW'] - 84) < 0.6 and abs(feed['thumbH'] - 84) < 0.6 and feed['thumbRadius'] == '12px', (feed['thumbW'], feed['thumbH'], feed['thumbRadius']))
    ok(f'[{tag}] 1px #F2F3F6 hairline divider between rows', feed['divider'] == '1px solid rgb(242, 243, 246)', feed['divider'])
    ok(f'[{tag}] no action buttons cluttering the feed rows', feed['buttons'] == 0, feed['buttons'])
    ok(f'[{tag}] row typography: 15.5px/600 name, 13px #868B94 meta on "Seongsu · 성수역"',
       abs(feed['titleSize'] - 15.5) < 0.6 and feed['titleWeight'] == '600' and abs(feed['metaSize'] - 13) < 0.6 and feed['metaColor'] == 'rgb(134, 139, 148)' and 'Seongsu · 성수역' in feed['meta'],
       (feed['titleSize'], feed['titleWeight'], feed['metaSize'], feed['metaColor'], feed['meta']))
    ok(f'[{tag}] inline tags: EN OK + Online Book / IG DM', feed['enTags'] == se_en and feed['bookTags'] == se_book and feed['dmTags'] == se_dm, (feed['enTags'], se_en, feed['bookTags'], se_book, feed['dmTags'], se_dm))
    ok(f'[{tag}] In 1-Day Plan indicator + "+ Plan" mini action', feed['planTags'] == 5 and feed['planMinis'] == n_se - 5, (feed['planTags'], feed['planMinis'], n_se))
    layout(page, f'{tag} home')
    if SHOTS and tag == '390':
        page.screenshot(path=str(SHOTS / 'preview-karrot-v3-home-390.png'))
    if SHOTS and tag == '360':
        page.screenshot(path=str(SHOTS / 'preview-karrot-v3-home-360.png'))

    # ── PDP detail sheet ────────────────────────────────────────────────
    page.locator('#shop-list .feed-row', has_text='Day’er Seongsu').click()
    page.wait_for_timeout(450)
    ok(f'[{tag}] tapping a row opens the PDP bottom sheet', visible(page, '#pdp-backdrop') and visible(page, '#pdp-sheet'))
    pdp = page.evaluate("""() => {
      const b = document.getElementById('pdp-body');
      const copy = b.querySelector('[data-action="dm"]');
      const cs = getComputedStyle(copy);
      return {
        text: b.innerText,
        name: b.querySelector('.pdp-name') ? b.querySelector('.pdp-name').textContent.trim() : '',
        ko: b.querySelector('.pdp-ko') ? b.querySelector('.pdp-ko').textContent.trim() : '',
        loc: b.querySelector('.pdp-loc') ? b.querySelector('.pdp-loc').innerText : '',
        facts: [...b.querySelectorAll('.fact-v')].map(e => e.textContent.trim()),
        dm: b.querySelector('.dm-box-text') ? b.querySelector('.dm-box-text').innerText : '',
        copyBg: cs.backgroundColor, copyText: copy.textContent.trim(),
        book: !!b.querySelector('[data-action="book"]'), ig: !!b.querySelector('[data-action="ig"]'), map: !!b.querySelector('[data-action="map"]'),
        plan: b.querySelector('.pdp-plan') ? b.querySelector('.pdp-plan').innerText.replace(/\\n/g, ' ').trim() : '',
      };
    }""")
    ok(f'[{tag}] PDP shows name, Korean name, neighbourhood · station',
       pdp['name'] == 'Day’er Seongsu' and pdp['ko'] == '데이어 성수' and 'Seongsu · 성수역' in pdp['loc'], (pdp['name'], pdp['ko'], pdp['loc']))
    ok(f'[{tag}] PDP shows booking method + price-in-DM', 'Online booking or Instagram DM' in pdp['facts'] and 'Quoted in DM' in pdp['facts'], pdp['facts'])
    ok(f'[{tag}] PDP has Korean DM preview box', '안녕하세요!' in pdp['dm'] and '데이어 성수' in pdp['dm'] and '[이름]' in pdp['dm'], pdp['dm'][:60].replace('\n', ' / '))
    ok(f'[{tag}] primary Copy Korean DM is Glow coral #E86F52 (not Karrot neon)',
       pdp['copyBg'] == 'rgb(232, 111, 82)' and pdp['copyText'] == 'Copy Korean DM', (pdp['copyBg'], pdp['copyText']))
    ok(f'[{tag}] secondary actions Book / Instagram / Map + plan action',
       pdp['book'] and pdp['ig'] and pdp['map'] and 'Change this slot' in pdp['plan'], (pdp['book'], pdp['ig'], pdp['map'], pdp['plan']))
    layout(page, f'{tag} pdp')
    if SHOTS and tag == '390':
        page.screenshot(path=str(SHOTS / 'preview-karrot-v3-pdp-390.png'))
    # copy DM from PDP
    page.locator('#pdp-body [data-action="dm"]').click()
    page.wait_for_timeout(350)
    clip = page.evaluate('navigator.clipboard.readText()')
    ok(f'[{tag}] Copy Korean DM writes the Korean DM to the clipboard', '안녕하세요!' in clip and '[이름]' in clip and '1명' in clip and '예약' in clip, clip[:70].replace('\n', ' / '))
    ok(f'[{tag}] toast confirms the copy', page.locator('#toast').is_visible() and 'Korean DM copied' in text(page, '#toast'), text(page, '#toast'))
    # ── PDP external links + Book click tracking ─────────────────────────
    book_href = page.locator('#pdp-body [data-action="book"]').get_attribute('href')
    ig_href = page.locator('#pdp-body [data-action="ig"]').get_attribute('href')
    map_href = page.locator('#pdp-body [data-action="map"]').get_attribute('href')
    ok(f'[{tag}] Book / Instagram / Map use the verified salon URLs',
       'fresha.com' in book_href and ig_href == 'https://ig.me/m/dayer__official' and 'map.naver.com' in map_href, (book_href[:50], ig_href, map_href[:40]))
    page.evaluate("() => document.querySelector('#pdp-body [data-action=\"book\"]').addEventListener('click', e => e.preventDefault(), { once: true })")
    page.locator('#pdp-body [data-action="book"]').click(); page.wait_for_timeout(200)
    # close with ×, reopen with keyboard, close with Escape
    page.click('#pdp-close'); page.wait_for_timeout(300)
    ok(f'[{tag}] PDP closes with ×', not visible(page, '#pdp-backdrop'))
    row = page.locator('#shop-list .feed-row', has_text='FUSS Seongsu')
    row.focus(); page.keyboard.press('Enter'); page.wait_for_timeout(400)
    ok(f'[{tag}] keyboard Enter on a row opens the PDP', visible(page, '#pdp-backdrop') and 'FUSS Seongsu' in text(page, '#pdp-body'))
    ok(f'[{tag}] a salon not in the plan offers "Add to 1-Day Plan" (FUSS: Book + Map, no Instagram)',
       'Add to 1-Day Plan' in page.locator('.pdp-plan').inner_text() and page.locator('#pdp-body [data-action="book"]').count() == 1 and page.locator('#pdp-body [data-action="ig"]').count() == 0, page.locator('.pdp-plan').inner_text())
    page.locator('.pdp-plan').click(); page.wait_for_timeout(450)
    ok(f'[{tag}] Add to 1-Day Plan flips the sheet to In 1-Day Plan — Change this slot', 'Change this slot' in page.locator('.pdp-plan').inner_text(), page.locator('.pdp-plan').inner_text())
    ok(f'[{tag}] Add to 1-Day Plan updates the 11:30 Head Spa stop', page.locator('#tl-list .day-stop[data-cat="headspa"] .feed-title').inner_text() == 'FUSS Seongsu', page.locator('#tl-list .day-stop[data-cat="headspa"] .feed-title').inner_text())
    ok(f'[{tag}] toast confirms the add', 'FUSS Seongsu' in text(page, '#toast') and '11:30' in text(page, '#toast'), text(page, '#toast'))
    # Change this slot from PDP → picker
    page.locator('.pdp-plan').click(); page.wait_for_timeout(450)
    ok(f'[{tag}] Change this slot opens the salon picker for that category',
       visible(page, '#pick-sheet') and not visible(page, '#pdp-backdrop') and text(page, '#pick-title') == 'Change Head Spa in Seongsu', text(page, '#pick-title'))
    hs_total = sum(1 for s in shops() if s['cat'] == 'headspa')
    hs_here = sum(1 for s in hood_shops('seongsu') if s['cat'] == 'headspa')
    g0 = page.locator('#pick-list .pick-group').nth(0).inner_text().lower()
    g1 = page.locator('#pick-list .pick-group').nth(1).inner_text().lower()
    ok(f'[{tag}] picker lists all {hs_total} head spa salons in Seoul ({hs_here} here + {hs_total - hs_here} elsewhere)',
       page.locator('#pick-list .pick-row').count() == hs_total and 'in seongsu' in g0 and str(hs_here) in g0 and 'other neighbourhoods' in g1 and str(hs_total - hs_here) in g1,
       page.locator('#pick-list .pick-group').all_inner_texts())
    ok(f'[{tag}] picker marks the current salon', page.locator('#pick-list .pick-row.is-active .pick-name').inner_text() == 'FUSS Seongsu')
    page.locator('#pick-list .pick-row', has_text='Day’er Seongsu').click(); page.wait_for_timeout(450)
    ok(f'[{tag}] picking a salon closes the sheet and restores the stop', not visible(page, '#pick-backdrop') and page.locator('#tl-list .day-stop[data-cat="headspa"] .feed-title').inner_text() == 'Day’er Seongsu')
    ok(f'[{tag}] pick saved in localStorage', json.loads(page.evaluate("localStorage.getItem('gds.karrot.v3')") or '{}').get('picks', {}).get('seongsu:headspa') == 'dayer-seongsu', page.evaluate("localStorage.getItem('gds.karrot.v3')"))
    # Escape closes picker
    page.locator('#shop-list .feed-row', has_text='ColorLover').click(); page.wait_for_timeout(400)
    page.keyboard.press('Escape'); page.wait_for_timeout(300)
    ok(f'[{tag}] PDP closes with Escape', not visible(page, '#pdp-backdrop'))

    # ── neighbourhood sheet ─────────────────────────────────────────────
    page.click('#hood-btn'); page.wait_for_timeout(350)
    ok(f'[{tag}] top-bar neighbourhood button opens a bottom sheet', visible(page, '#hood-backdrop') and visible(page, '#hood-sheet'))
    hoods = page.locator('#hood-list .hood-row').all_inner_texts()
    ok(f'[{tag}] sheet lists Seongsu / Hongdae / Myeongdong / Gangnam / All Seoul',
       len(hoods) == 5 and all(any(k in x for x in hoods) for k in ['Seongsu', 'Hongdae', 'Myeongdong', 'Gangnam', 'All Seoul']), [h.replace('\n', ' | ') for h in hoods])
    ok(f'[{tag}] current neighbourhood is checked', page.locator('#hood-list .hood-row.is-active').count() == 1 and 'Seongsu' in page.locator('#hood-list .hood-row.is-active').inner_text())
    layout(page, f'{tag} hood sheet')
    page.locator('#hood-list .hood-row', has_text='Hongdae').click(); page.wait_for_timeout(400)
    ok(f'[{tag}] picking Hongdae updates the top bar label', text(page, '#hood-label').strip() == 'Hongdae' and not visible(page, '#hood-backdrop'), text(page, '#hood-label'))
    hd_pop = sort_popular(hood_shops('hongdae'))
    n_hd = len(hood_shops('hongdae'))
    ok(f'[{tag}] Hongdae feed shows all {n_hd} rows, Most Popular first is {hd_pop[0]["name"]}',
       page.locator('#shop-list .feed-item').count() == n_hd and page.locator('#shop-list .feed-title').first.inner_text() == hd_pop[0]['name'], page.locator('#shop-list .feed-title').all_inner_texts()[:3])
    # All Seoul
    page.click('#hood-btn'); page.wait_for_timeout(300)
    page.locator('#hood-list .hood-row', has_text='All Seoul').click(); page.wait_for_timeout(450)
    ok(f'[{tag}] All Seoul loads all {n_all} salons from /api/shops', text(page, '#hood-label').strip() == 'All Seoul' and page.locator('#shop-list .feed-item').count() == n_all and text(page, '#results-count') == f'{n_all} salons in Seoul', (text(page, '#results-count')))
    layout(page, f'{tag} all seoul')
    page.click('#hood-btn'); page.wait_for_timeout(300)
    page.locator('#hood-list .hood-row', has_text='Seongsu').click(); page.wait_for_timeout(400)
    ok(f'[{tag}] back to Seongsu', text(page, '#hood-label').strip() == 'Seongsu' and page.locator('#shop-list .feed-item').count() == n_se)

    # ── category chips + filters + sort ─────────────────────────────────
    page.locator('.cat-chip', has_text='Head Spa').click(); page.wait_for_timeout(300)
    n_hs = sum(1 for s in hood_shops('seongsu') if s['cat'] == 'headspa')
    ok(f'[{tag}] Head Spa chip → {n_hs} Seongsu head spas', page.locator('#shop-list .feed-item').count() == n_hs and text(page, '#results-count') == f'{n_hs} salons in Seongsu', page.locator('#shop-list .feed-title').all_inner_texts())
    ok(f'[{tag}] Head Spa chip is now the black active chip', page.locator('.cat-chip.is-active').inner_text().strip() == 'Head Spa')
    page.locator('.cat-chip', has_text='All').first.click(); page.wait_for_timeout(300)
    page.locator('.fchip', has_text='Online Booking').click(); page.wait_for_timeout(300)
    ok(f'[{tag}] Online Booking filter → {se_book} online-bookable Seongsu salons', page.locator('#shop-list .feed-item').count() == se_book and page.locator('#shop-list .tag-book').count() == se_book, page.locator('#shop-list .feed-item').count())
    page.locator('.fchip', has_text='English OK').click(); page.wait_for_timeout(300)
    n_both = sum(1 for s in hood_shops('seongsu') if s.get('online_booking') and s.get('en_ok'))
    ok(f'[{tag}] English OK added → {n_both} both', page.locator('#shop-list .feed-item').count() == n_both and page.locator('#shop-list .tag-en').count() == n_both, page.locator('#shop-list .feed-title').all_inner_texts())
    page.locator('.fchip', has_text='Online Booking').click(); page.wait_for_timeout(200)
    ok(f'[{tag}] English OK alone → {se_en}', page.locator('#shop-list .feed-item').count() == se_en)
    page.locator('.fchip', has_text='English OK').click(); page.wait_for_timeout(200)
    ok(f'[{tag}] filters cleared → back to {n_se}', page.locator('#shop-list .feed-item').count() == n_se)
    page.select_option('#sort-select', 'az'); page.wait_for_timeout(300)
    az_first = sorted([s['name'] for s in hood_shops('seongsu')], key=lambda x: x.lower())[0]
    ok(f'[{tag}] A–Z sort puts {az_first} first', page.locator('#shop-list .feed-title').first.inner_text() == az_first, page.locator('#shop-list .feed-title').first.inner_text())
    page.select_option('#sort-select', 'popular'); page.wait_for_timeout(300)
    pop_first = sort_popular(hood_shops('seongsu'))[0]['name']
    ok(f'[{tag}] Most Popular sort puts {pop_first} first', page.locator('#shop-list .feed-title').first.inner_text() == pop_first, page.locator('#shop-list .feed-title').first.inner_text())

    # ── search overlay ──────────────────────────────────────────────────
    page.click('#search-toggle'); page.wait_for_timeout(350)
    ok(f'[{tag}] search icon toggles a clean search bar under the top bar',
       visible(page, '#search-bar') and page.get_attribute('#search-toggle', 'aria-expanded') == 'true' and not visible(page, '#cat-chips') and not visible(page, '#banner'), (visible(page, '#search-bar'), visible(page, '#banner')))
    layout(page, f'{tag} search open')
    if SHOTS and tag == '390':
        page.screenshot(path=str(SHOTS / 'preview-karrot-v3-search-390.png'))
    page.fill('#search-input', 'nails'); page.wait_for_timeout(450)
    exp_nails = [s['name'] for s in search_expected('seongsu', 'nails')]
    ok(f'[{tag}] search "nails" → {len(exp_nails)} matching Seongsu salons', page.locator('#shop-list .feed-title').all_inner_texts() == exp_nails, page.locator('#shop-list .feed-title').all_inner_texts())
    page.fill('#search-input', 'scalp'); page.wait_for_timeout(450)
    exp_scalp = [s['name'] for s in search_expected('seongsu', 'scalp')]
    ok(f'[{tag}] search "scalp" → {len(exp_scalp)} matching head spas', page.locator('#shop-list .feed-title').all_inner_texts() == exp_scalp, page.locator('#shop-list .feed-title').all_inner_texts())
    page.fill('#search-input', 'zzzzqq'); page.wait_for_timeout(450)
    ok(f'[{tag}] no match → empty state offers Search all Seoul', visible(page, '#empty-state') and 'No salons match' in text(page, '#empty-title') and text(page, '#empty-reset') == 'Search all Seoul', text(page, '#empty-title'))
    page.click('#empty-reset'); page.wait_for_timeout(400)
    ok(f'[{tag}] Search all Seoul switches scope to All Seoul', text(page, '#hood-label').strip() == 'All Seoul' and 'Seoul' in text(page, '#results-count'))
    page.fill('#search-input', 'zzzzqq'); page.wait_for_timeout(450)
    page.click('#empty-reset'); page.wait_for_timeout(350)
    ok(f'[{tag}] Show all salons clears the query → {n_all} salons', page.locator('#shop-list .feed-item').count() == n_all, text(page, '#results-count'))
    page.fill('#search-input', 'olive young'); page.wait_for_timeout(450)
    ok(f'[{tag}] "olive young" search points to the 1-Day Plan', 'Olive Young' in text(page, '#empty-title') and text(page, '#empty-reset') == 'Open 1-Day Plan', text(page, '#empty-title'))
    page.click('#empty-reset'); page.wait_for_timeout(400)
    ok(f'[{tag}] Open 1-Day Plan closes search and opens the 1-Day tab', visible(page, '#panel-day') and not visible(page, '#panel-home') and not visible(page, '#search-bar'))
    page.click('#tab-home'); page.wait_for_timeout(300)
    page.click('#hood-btn'); page.wait_for_timeout(300)
    page.locator('#hood-list .hood-row', has_text='Seongsu').click(); page.wait_for_timeout(400)
    ok(f'[{tag}] search is closed and Seongsu feed restored', not visible(page, '#search-bar') and page.locator('#shop-list .feed-item').count() == n_se)

    # ── 1-Day plan tab ──────────────────────────────────────────────────
    page.click('#tab-day'); page.wait_for_timeout(400)
    ok(f'[{tag}] bottom tab 2 opens the 1-Day plan', visible(page, '#panel-day') and not visible(page, '#panel-home'))
    day = page.evaluate("""() => {
      const stops = [...document.querySelectorAll('#tl-list .day-stop')];
      return {
        title: document.getElementById('tl-title').textContent.trim(),
        sub: document.getElementById('tl-sub').textContent.trim(),
        times: stops.map(s => s.querySelector('.stop-time').textContent.trim()),
        cats: stops.map(s => s.querySelector('.stop-cat').textContent.trim()),
        firstShop: stops[0].querySelector('.feed-title').textContent.trim(),
        changes: document.querySelectorAll('#tl-list .change-btn').length,
        thumbs: document.querySelectorAll('#tl-list .thumb').length,
        oyNote: stops[3].querySelector('.stop-note') ? stops[3].querySelector('.stop-note').textContent.trim() : '',
        oyChange: stops[3].querySelectorAll('.change-btn').length,
      };
    }""")
    ok(f'[{tag}] 1-Day shows 6 time-ordered stops', day['title'] == 'Your Seongsu day' and day['sub'].startswith('6 stops · 10:00 – 16:55') and len(day['times']) == 6, (day['title'], day['sub']))
    ok(f'[{tag}] times: 10:00 · 11:30 · 12:45 · 14:00 · 14:55 · 16:10', day['times'] == ['10:00', '11:30', '12:45', '14:00', '14:55', '16:10'], day['times'])
    ok(f'[{tag}] labels: Personal Color → Head Spa → Gel Nails → Olive Young → Makeup → Profile Photo',
       day['cats'] == ['Personal Color', 'Head Spa', 'Gel Nails', 'Olive Young', 'Makeup', 'Profile Photo'], day['cats'])
    ok(f'[{tag}] each stop is a Karrot row with 84px thumb; 5 salons carry a Change button, Olive Young is a shop stop',
       day['thumbs'] == 6 and day['changes'] == 5 and day['oyNote'] == 'Shop stop' and day['oyChange'] == 0 and day['firstShop'] == 'ColorLover', day)
    layout(page, f'{tag} day')
    if SHOTS and tag == '390':
        page.screenshot(path=str(SHOTS / 'preview-karrot-v3-timeline-390.png'))
    # Change salon flow
    page.locator('#tl-list .day-stop[data-cat="color"] .change-btn').click(); page.wait_for_timeout(400)
    ok(f'[{tag}] Change opens the picker: "Change Personal Color in Seongsu" at 10:00',
       visible(page, '#pick-sheet') and text(page, '#pick-title') == 'Change Personal Color in Seongsu' and '10:00' in text(page, '#pick-sub'), (text(page, '#pick-title'), text(page, '#pick-sub')))
    color_total = sum(1 for s in shops() if s['cat'] == 'color')
    ok(f'[{tag}] picker lists all {color_total} personal colour salons in Seoul, ColorLover current',
       page.locator('#pick-list .pick-row').count() == color_total and page.locator('#pick-list .pick-row.is-active .pick-name').inner_text() == 'ColorLover', page.locator('#pick-list .pick-row').count())
    layout(page, f'{tag} picker')
    if SHOTS and tag == '390':
        page.screenshot(path=str(SHOTS / 'preview-karrot-v3-picker-390.png'))
    page.locator('#pick-list .pick-row', has_text='In The Pink').click(); page.wait_for_timeout(450)
    ok(f'[{tag}] picking In The Pink swaps the 10:00 stop', not visible(page, '#pick-backdrop') and page.locator('#tl-list .day-stop[data-cat="color"] .feed-title').inner_text() == 'In The Pink', page.locator('#tl-list .day-stop[data-cat="color"] .feed-title').inner_text())
    ok(f'[{tag}] toast + localStorage confirm the swap',
       'In The Pink' in text(page, '#toast') and '10:00' in text(page, '#toast') and json.loads(page.evaluate("localStorage.getItem('gds.karrot.v3')") or '{}').get('picks', {}).get('seongsu:color') == 'in-the-pink', text(page, '#toast'))
    # cross-hood pick for head spa
    page.locator('#tl-list .day-stop[data-cat="headspa"] .change-btn').click(); page.wait_for_timeout(400)
    ok(f'[{tag}] second picker: "Change Head Spa in Seongsu" at 11:30', text(page, '#pick-title') == 'Change Head Spa in Seongsu' and '11:30' in text(page, '#pick-sub'), text(page, '#pick-title'))
    page.locator('#pick-list .pick-row', has_text='THE SEOL:HA').click(); page.wait_for_timeout(450)
    ok(f'[{tag}] a Hongdae salon can fill the Seongsu slot and keeps its own station',
       page.locator('#tl-list .day-stop[data-cat="headspa"] .feed-title').inner_text() == 'THE SEOL:HA' and 'Hongdae · 홍대입구역' in page.locator('#tl-list .day-stop[data-cat="headspa"] .feed-meta-line').inner_text(),
       page.locator('#tl-list .day-stop[data-cat="headspa"] .feed-meta-line').inner_text())
    # capture pre-reload tracking buffer (dataLayer resets on reload)
    evs_pre = page.evaluate("[...new Set((window.dataLayer || []).map(e => e.event))]")
    qa_pre = page.evaluate("() => (window.dataLayer || []).filter(e => e.event).every(e => e.qa === true)")
    # persistence across reload
    page.reload(wait_until='networkidle')
    page.wait_for_function('window.__GDS_READY__ === true', timeout=10000)
    page.wait_for_timeout(500)
    ok(f'[{tag}] after reload the 1-Day tab is remembered with both picks',
       visible(page, '#panel-day') and page.locator('#tl-list .day-stop[data-cat="color"] .feed-title').inner_text() == 'In The Pink' and page.locator('#tl-list .day-stop[data-cat="headspa"] .feed-title').inner_text() == 'THE SEOL:HA',
       (page.locator('#tl-list .day-stop[data-cat="color"] .feed-title').inner_text(), page.locator('#tl-list .day-stop[data-cat="headspa"] .feed-title').inner_text()))

    # ── Taxi tab (cross-hood salon) ─────────────────────────────────────
    page.click('#tab-taxi'); page.wait_for_timeout(400)
    ok(f'[{tag}] bottom tab 3 opens the Taxi card', visible(page, '#panel-taxi') and not visible(page, '#panel-day'))
    chips_taxi = page.locator('#taxi-stops .stop-chip').all_inner_texts()
    ok(f'[{tag}] taxi stop switcher shows the 5 salon stops', len(chips_taxi) == 5 and '10:00' in chips_taxi[0] and '16:10' in chips_taxi[4], [c.replace('\n', ' ') for c in chips_taxi])
    t0 = text(page, '#taxi-card')
    size0 = page.evaluate("() => parseFloat(getComputedStyle(document.querySelector('.taxi-name')).fontSize)")
    ok(f'[{tag}] big-text Korean card for the first stop (인더핑크 at 10:00)', '기사님, 여기로 가주세요.' in t0 and '인더핑크' in t0 and '성수역 근처' in t0 and size0 >= 30, (t0.replace('\n', ' | '), size0))
    page.locator('#taxi-stops .stop-chip', has_text='Head Spa').click(); page.wait_for_timeout(350)
    t1 = text(page, '#taxi-card')
    ok(f'[{tag}] switching to the cross-hood stop shows its own Korean station (더설하 · 홍대입구역 근처)', '더설하' in t1 and '홍대입구역 근처' in t1, t1.replace('\n', ' | '))
    layout(page, f'{tag} taxi')
    if SHOTS and tag == '390':
        page.screenshot(path=str(SHOTS / 'preview-karrot-v3-taxi-390.png'))

    # ── restore the default Seongsu picks through the picker ────────────
    page.click('#tab-day'); page.wait_for_timeout(400)
    page.locator('#tl-list .day-stop[data-cat="color"] .change-btn').click(); page.wait_for_timeout(350)
    page.locator('#pick-list .pick-row', has_text='ColorLover').click(); page.wait_for_timeout(450)
    page.locator('#tl-list .day-stop[data-cat="headspa"] .change-btn').click(); page.wait_for_timeout(350)
    page.locator('#pick-list .pick-row', has_text='Day’er Seongsu').click(); page.wait_for_timeout(450)
    ok(f'[{tag}] defaults restored via the picker (ColorLover, Day’er Seongsu)',
       page.locator('#tl-list .day-stop[data-cat="color"] .feed-title').inner_text() == 'ColorLover' and page.locator('#tl-list .day-stop[data-cat="headspa"] .feed-title').inner_text() == 'Day’er Seongsu',
       (page.locator('#tl-list .day-stop[data-cat="color"] .feed-title').inner_text(), page.locator('#tl-list .day-stop[data-cat="headspa"] .feed-title').inner_text()))
    # tapping a timeline stop opens the same PDP sheet
    page.locator('#tl-list .day-stop[data-cat="nails"] .stop-row').click(); page.wait_for_timeout(400)
    ok(f'[{tag}] tapping a 1-Day stop opens the PDP sheet', visible(page, '#pdp-backdrop') and '5x5 Nail Studio' in text(page, '#pdp-body'))
    page.keyboard.press('Escape'); page.wait_for_timeout(300)

    # ── Haetae chat tab ─────────────────────────────────────────────────
    page.click('#tab-haetae'); page.wait_for_timeout(450)
    ok(f'[{tag}] bottom tab 4 opens the Haetae chat screen', visible(page, '#panel-haetae') and not page.evaluate("() => getComputedStyle(document.getElementById('topbar')).display !== 'none'"))
    ok(f'[{tag}] chat header shows the circular Haetae avatar and name',
       visible(page, '.chat-avatar') and text(page, '.chat-title').strip() == 'Haetae' and 'Seoul beauty guide' in text(page, '.chat-status'))
    ok(f'[{tag}] Haetae greeting is in the log', 'Haetae' in text(page, '#haetae-log'))
    q = page.locator('#haetae-quick .chat-chip').all_inner_texts()
    ok(f'[{tag}] 3 quick prompt chips', q[:3] == ['3 hours in Seongsu?', 'Head spa in Hongdae', 'Write Korean DM for 2'], q)
    layout(page, f'{tag} haetae')
    if SHOTS and tag == '390':
        page.screenshot(path=str(SHOTS / 'preview-karrot-v3-haetae-390.png'))
    page.locator('#haetae-quick .chat-chip', has_text='3 hours in Seongsu?').click(); page.wait_for_timeout(400)
    log = text(page, '#haetae-log')
    se_color = sorted([s for s in hood_shops('seongsu') if s['cat'] == 'color'], key=lambda s: s.get('order', 0))[0]['name']
    se_head = sorted([s for s in hood_shops('seongsu') if s['cat'] == 'headspa'], key=lambda s: s.get('order', 0))[0]['name']
    ok(f'[{tag}] "3 hours in Seongsu?" → route + picks + Korean DM',
       '3 hours' in log and 'Personal Color → Head Spa' in log and se_color in log and se_head in log and '안녕하세요!' in log, log[-240:].replace('\n', ' | '))
    ok(f'[{tag}] Haetae shows pick cards', page.locator('#haetae-log .chat-pick').count() >= 2, page.locator('#haetae-log .chat-pick').count())
    if SHOTS and tag == '390':
        page.screenshot(path=str(SHOTS / 'preview-karrot-v3-haetae-reply-390.png'))
    hd_head = sorted([s for s in hood_shops('hongdae') if s['cat'] == 'headspa'], key=lambda s: (-rec_score(s), s.get('order', 0)))
    hd_top = hd_head[:2]
    page.fill('#haetae-input', 'Head spa in Hongdae'); page.click('#haetae-send'); page.wait_for_timeout(400)
    log = text(page, '#haetae-log')
    ok(f'[{tag}] free-text "Head spa in Hongdae" → top Hongdae head spas ({hd_top[0]['name']}, {hd_top[1]['name']})',
       hd_top[0]['name'] in log and hd_top[1]['name'] in log and 'Hongdae' in log, hd_top[0]['name'] + ' / ' + hd_top[1]['name'])
    ok(f'[{tag}] chat input clears and send disables', page.input_value('#haetae-input') == '' and page.locator('#haetae-send').is_disabled())
    page.fill('#haetae-input', 'Write Korean DM for 2'); page.press('#haetae-input', 'Enter'); page.wait_for_timeout(400)
    log = text(page, '#haetae-log')
    ok(f'[{tag}] "Write Korean DM for 2" → 2명 DM for {hd_top[0]['name']}', '2 people' in log and '2명' in log and hd_top[0]['name'] in log and hd_top[0]['ko'] in log, log[-220:].replace('\n', ' | '))
    page.locator('#haetae-log .chat-dm-actions [data-action="dm"]').last.click(); page.wait_for_timeout(350)
    clip2 = page.evaluate('navigator.clipboard.readText()')
    ok(f'[{tag}] Copy Korean DM inside chat → clipboard has 2명', '2명' in clip2 and '안녕하세요' in clip2 and hd_top[0]['ko'] in clip2, clip2[:70].replace('\n', ' / '))
    layout(page, f'{tag} haetae after replies')
    chip = page.locator('#haetae-log .chat-chip').last
    chip_txt = chip.inner_text()
    chip.click(); page.wait_for_timeout(400)
    ok(f'[{tag}] follow-up chip answers', chip_txt in text(page, '#haetae-log'), chip_txt)

    # ── tabs: one panel at a time ───────────────────────────────────────
    vis = page.evaluate("() => ['panel-home','panel-day','panel-taxi','panel-haetae'].filter(id => { const el = document.getElementById(id); return !el.hidden && el.getClientRects().length; })")
    ok(f'[{tag}] exactly one panel is visible on the Haetae tab', vis == ['panel-haetae'], vis)
    page.click('#tab-home'); page.wait_for_timeout(400)
    vis = page.evaluate("() => ['panel-home','panel-day','panel-taxi','panel-haetae'].filter(id => { const el = document.getElementById(id); return !el.hidden && el.getClientRects().length; })")
    ok(f'[{tag}] Home tab returns to the feed', vis == ['panel-home'] and page.locator('#shop-list .feed-item').count() == n_se, vis)

    # ── bottom tab bar ──────────────────────────────────────────────────
    tb = page.evaluate("""() => {
      const bar = document.getElementById('tabbar'); const r = bar.getBoundingClientRect(); const cs = getComputedStyle(bar);
      const tabs = [...bar.querySelectorAll('.tab')];
      return { bottom: r.bottom, top: r.top, h: r.height, pos: cs.position, count: tabs.length,
               labels: tabs.map(t => t.innerText.replace(/\\n/g, ' ').trim()),
               active: tabs.filter(t => t.classList.contains('is-active')).map(t => t.getAttribute('data-tab')),
               avatar: !!bar.querySelector('#tab-haetae .tab-avatar') };
    }""")
    ok(f'[{tag}] sticky bottom 4-tab bar: Home · 1-Day · Taxi · Haetae',
       tb['pos'] == 'fixed' and abs(tb['h'] - 60) < 1 and abs(tb['bottom'] - h) < 1 and tb['count'] == 4 and tb['labels'] == ['Home', '1-Day', 'Taxi', 'Haetae'] and tb['active'] == ['home'] and tb['avatar'],
       tb)

    # ── tracking buffer ─────────────────────────────────────────────────
    dl = page.evaluate('window.dataLayer || []')
    evs = evs_pre + [e.get('event') for e in dl]
    want = ['page_view', 'shop_view', 'dm_copy', 'shop_click', 'timeline_pick', 'timeline_picker_open', 'hood_select', 'search_used', 'view_switch', 'driver_card_opened', 'haetae_open', 'haetae_prompt']
    ok(f'[{tag}] funnel events tracked: ' + ', '.join(want), all(x in evs for x in want), sorted(set(evs)))
    qa_post = all(e.get('qa') is True for e in dl if e.get('event'))
    ok(f'[{tag}] QA browser events flagged qa:true', qa_pre and qa_post, 'navigator.webdriver')
    ok(f'[{tag}] zero console errors', not console_errors, console_errors[:3])
    ok(f'[{tag}] zero failed requests', not failed_requests, failed_requests[:3])
    ctx.close()


def api_checks(b):
    ctx = b.new_context()
    page = ctx.new_page()
    r = page.goto(URL.rstrip('/') + '/api/shops', wait_until='networkidle')
    body = page.inner_text('body')
    try:
        j = json.loads(body)
    except Exception:
        j = {}
    ok('/api/shops returns the KV-backed catalog JSON', r.status == 200 and j.get('ok') is True and len(j.get('shops', [])) >= 40, (r.status, j.get('count'), j.get('source')))
    if j.get('shops'):
        s = j['shops'][0]
        ok('/api/shops keeps shop fields (id, name, ko, hood, cat, flags)',
           all(k in s for k in ['id', 'name', 'ko', 'hood', 'cat', 'station', 'note', 'online_booking', 'dm_only', 'en_ok']), list(s.keys()))
    ctx.close()


def main():
    with sync_playwright() as p:
        b = p.chromium.launch()
        global API
        API = fetch_api()
        print('API catalog:', API.get('source'), API.get('count'), len(API.get('shops', [])))
        main_run(b, 390, 844, '390')
        if not SKIP_360:
            main_run(b, 360, 740, '360')
        if not LOCAL:
            api_checks(b)
        b.close()
    if srv:
        srv.shutdown()
    fails = [r for r in RESULTS if not r[0]]
    print('\n==== %d passed, %d failed ====' % (len(RESULTS) - len(fails), len(fails)))
    for _, n, d in fails:
        print('FAILED:', n, '—', d)
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
