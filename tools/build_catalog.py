#!/usr/bin/env python3
"""Build preview/functions/api/shops.js (built-in 40-shop catalog) from the
Glow Day Seoul data.js source, adding truthful, deterministic metadata:

  online_booking : the salon has its own online booking page (bookingUrl)
  dm_only        : no booking page, so Instagram DM is the way in (ig exists)
  en_ok          : the booking path is an English-language page (URL evidence)
  popular        : curated editor shortlist (NOT review counts)
  rating / review_count : null until real review data is written to KV

Usage: python3 tools/build_catalog.py <data.js> <out shops.js>
"""
import json
import re
import sys
import unicodedata

SRC = sys.argv[1] if len(sys.argv) > 1 else '/workspace/projects/glowdayseoul/data.js'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/workspace/tmp/gds-karrot/functions/api/shops.js'
src = open(SRC, encoding='utf-8').read()

# ── parse venues ────────────────────────────────────────────────────────────
VENUE_RE = re.compile(
    r"\{\s*hood:\s*'(?P<hood>[^']+)',\s*cat:\s*'(?P<cat>[^']+)',\s*"
    r"name:\s*'(?P<name>[^']+)',\s*ko:\s*'(?P<ko>[^']+)',\s*"
    r"ig:\s*(?P<ig>null|'[^']*'),\s*price:\s*(?P<price>\[[^\]]*\]|null),\s*"
    r"(?:bookingUrl:\s*'(?P<bookingUrl>[^']*)',\s*)?"
    r"station:\s*'(?P<station>[^']*)',\s*note:\s*'(?P<note>[^']*)'\s*\}",
    re.S,
)
venues = []
for m in VENUE_RE.finditer(src):
    d = m.groupdict()
    ig = None if d['ig'] == 'null' else d['ig'].strip("'")
    venues.append({
        'hood': d['hood'], 'cat': d['cat'], 'name': d['name'], 'ko': d['ko'],
        'ig': ig, 'bookingUrl': d.get('bookingUrl') or None,
        'station': d['station'], 'note': d['note'].replace("\\'", "'"),
    })
assert len(venues) == 40, f'expected 40 venues, parsed {len(venues)}'

# ── parse neighbourhoods ────────────────────────────────────────────────────
hood_block = src[src.index('const neighborhoods = ['):src.index('const categories = [')]
NEIGH_RE = re.compile(
    r"\{\s*id:\s*'(?P<id>[^']+)',\s*name:\s*'(?P<name>[^']+)',\s*short:\s*'(?P<short>[^']+)',\s*"
    r"ko:\s*'(?P<ko>[^']+)',\s*station:\s*'(?P<station>[^']+)',\s*stationKo:\s*'(?P<stationKo>[^']+)',\s*"
    r"line:\s*'(?P<line>[^']+)',\s*desc:\s*'(?P<desc>[^']+)',\s*"
    r"long:\s*'(?P<long>[^']*)'\s*\}", re.S)
hoods = [m.groupdict() for m in NEIGH_RE.finditer(hood_block)]
assert len(hoods) == 4, f'expected 4 hoods, parsed {len(hoods)}'
for h in hoods:
    h['stationShort'] = h['station'].replace(' Station', ' Stn').replace('Hongik Univ.', 'Hongik Univ.')

# ── parse categories ────────────────────────────────────────────────────────
cat_block = src[src.index('const categories = ['):src.index('// price: [low, high]')]
CAT_RE = re.compile(
    r"\{\s*id:\s*'(?P<id>[^']+)',\s*name:\s*'(?P<name>[^']+)',\s*short:\s*'(?P<short>[^']+)',\s*"
    r"quizDesc:\s*'(?P<quizDesc>[^']+)',\s*ko:\s*'(?P<ko>[^']+)',\s*duration:\s*(?P<duration>\d+),\s*"
    r"(?:booking:\s*(?P<booking>false),\s*)?why:\s*'(?P<why>[^']+)',\s*tip:\s*'(?P<tip>[^']*)'\s*\}",
    re.S)
cats = []
for m in CAT_RE.finditer(cat_block):
    d = m.groupdict()
    d['duration'] = int(d['duration'])
    d['booking'] = d.get('booking') != 'false'
    cats.append(d)
assert len(cats) == 6, f'expected 6 cats, parsed {len(cats)}'

# ── metadata ────────────────────────────────────────────────────────────────
EN_URL = re.compile(
    r'creatrip\.com/en|fresha\.com|/en(?:/|$)|^https?://en\.', re.I)

POPULAR_ORDER = [
    'ColorLover', 'Day’er Seongsu', 'LIU MAKEUP',
    'Colour of You', 'THE SEOL:HA', 'Daylean Makeup',
    'MyColorLab', 'MOCLOCK', 'ARGYOL',
    'Colour Signal', 'Ocollor Sinsa', 'Scalpit',
]


def slugify(name):
    s = unicodedata.normalize('NFKD', name).encode('ascii', 'ignore').decode('ascii')
    s = re.sub(r'[^a-zA-Z0-9]+', '-', s).strip('-').lower()
    return s


shops = []
seen = set()
for i, v in enumerate(venues):
    sid = slugify(v['name'])
    assert sid not in seen, f'duplicate id {sid}'
    seen.add(sid)
    booking = v['bookingUrl']
    en_ok = bool(booking and EN_URL.search(booking))
    pop_rank = POPULAR_ORDER.index(v['name']) + 1 if v['name'] in POPULAR_ORDER else None
    shops.append({
        'id': sid,
        'name': v['name'],
        'ko': v['ko'],
        'hood': v['hood'],
        'cat': v['cat'],
        'station': v['station'],
        'note': v['note'],
        'ig': v['ig'],
        'bookingUrl': booking,
        'online_booking': bool(booking),
        'dm_only': (not booking) and bool(v['ig']),
        'en_ok': en_ok,
        'popular': pop_rank is not None,
        'pop_rank': pop_rank,
        'rating': None,
        'review_count': None,
    })

print('en_ok:', sum(1 for s in shops if s['en_ok']), '/ online:', sum(1 for s in shops if s['online_booking']),
      '/ dm_only:', sum(1 for s in shops if s['dm_only']), '/ popular:', sum(1 for s in shops if s['popular']))
for s in shops:
    print(f"  {s['hood']:11} {s['cat']:10} {s['name']:22} en={int(s['en_ok'])} online={int(s['online_booking'])} dm={int(s['dm_only'])} pop={int(s['popular'])}")

by_id = {s['id']: s for s in shops}
cat_names = {c['id'] for c in cats}
hood_ids = [h['id'] for h in hoods]
assert all(s['hood'] in hood_ids and s['cat'] in cat_names for s in shops)

js = r'''/* Glow Day Seoul — zero-redeploy shop catalog (Cloudflare Pages Function)
   Route: GET /api/shops   (also HEAD)

   Reads the catalog from Workers KV (GDS_KV, key "shops_catalog_v1") when it is
   populated, and otherwise falls back to the built-in 40 curated salons — the
   same list as data.js, with truthful flags derived from each booking link:

     online_booking  the salon has its own online booking page (bookingUrl)
     dm_only         no booking page; Instagram DM is the way in (ig handle)
     en_ok           the booking path is an English-language page (URL evidence)
     popular         curated editor shortlist — NOT review counts
     rating / review_count   null until real review data is written to KV

   KV record shape (shops_catalog_v1, JSON):
     { "version": 1, "updated_at": "2026-12-25T00:00:00Z",
       "shops": [ { "id": "colorlover", ...shop fields..., "rating": 4.7, "review_count": 128 } ] }

   A KV shop with a known id overrides that built-in record (field by field);
   an unknown id is appended. Invalid KV data is ignored, so a bad write can
   never break the page — the built-in catalog is always a valid answer.
   No review counts or ratings are invented: those fields stay null until KV
   carries real numbers. */

const KV_KEY = 'shops_catalog_v1';
const CATALOG_VERSION = 1;

const HOOD_IDS = __HOOD_IDS__;
const CAT_IDS = __CAT_IDS__;

const NEIGHBORHOODS = __NEIGHBORHOODS__;

const CATEGORIES = __CATEGORIES__;

const BUILTIN_SHOPS = __SHOPS__;

function slug(s) {
  return String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'shop';
}

function str(v, max) {
  if (typeof v !== 'string') return null;
  const s = v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
  return s ? s.slice(0, max) : null;
}

function mkShop(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const hood = HOOD_IDS.indexOf(raw.hood) > -1 ? raw.hood : null;
  const cat = CAT_IDS.indexOf(raw.cat) > -1 ? raw.cat : null;
  const name = str(raw.name, 80);
  if (!name || !hood || !cat) return null;

  let ig = str(raw.ig, 60);
  if (ig) ig = ig.replace(/^@+/, '').replace(/[^A-Za-z0-9._]/g, '') || null;

  let bookingUrl = str(raw.bookingUrl, 400);
  if (bookingUrl && !/^https:\/\//i.test(bookingUrl)) bookingUrl = null;

  let rating = (raw.rating === null || raw.rating === undefined || raw.rating === '') ? NaN : Number(raw.rating);
  rating = (Number.isFinite(rating) && rating > 0 && rating <= 5) ? Math.round(rating * 10) / 10 : null;
  let reviews = (raw.review_count === null || raw.review_count === undefined || raw.review_count === '') ? NaN : Number(raw.review_count);
  reviews = (Number.isFinite(reviews) && reviews >= 0) ? Math.floor(reviews) : null;

  let popRank = Number(raw.pop_rank);
  popRank = (Number.isFinite(popRank) && popRank > 0) ? Math.floor(popRank) : null;

  return {
    id: slug(raw.id || name),
    name: name,
    ko: str(raw.ko, 60) || '',
    hood: hood,
    cat: cat,
    station: str(raw.station, 80) || '',
    note: str(raw.note, 160) || '',
    ig: ig,
    bookingUrl: bookingUrl,
    online_booking: !!bookingUrl,
    dm_only: !bookingUrl && !!ig,
    en_ok: raw.en_ok === true,
    popular: raw.popular === true || popRank !== null,
    pop_rank: popRank,
    rating: rating,
    review_count: reviews
  };
}

function builtinCatalog() {
  const out = [];
  for (let i = 0; i < BUILTIN_SHOPS.length; i++) {
    const s = mkShop(BUILTIN_SHOPS[i]);
    if (s) out.push(s);
  }
  return out;
}

function mergeCatalog(kvRecord) {
  const base = builtinCatalog();
  if (!kvRecord || typeof kvRecord !== 'object' || !Array.isArray(kvRecord.shops) || !kvRecord.shops.length) {
    return { shops: base, source: 'builtin', kvCount: 0 };
  }
  const byId = {};
  base.forEach(function (s) { byId[s.id] = s; });
  let kvCount = 0;
  kvRecord.shops.forEach(function (raw) {
    if (!raw || typeof raw !== 'object') return;
    const id = slug(raw.id || raw.name || '');
    const existing = byId[id];
    const merged = mkShop(Object.assign({}, existing || {}, raw, { id: id }));
    if (!merged) return;
    // review numbers only come from KV; never from the built-in list
    if (existing) {
      merged.rating = (raw.rating != null) ? merged.rating : existing.rating;
      merged.review_count = (raw.review_count != null) ? merged.review_count : existing.review_count;
    }
    byId[id] = merged;
    kvCount++;
  });
  const shops = [];
  Object.keys(byId).forEach(function (k) { shops.push(byId[k]); });
  return { shops: shops, source: 'kv', kvCount: kvCount };
}

function json(body, status, cacheControl) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheControl || 'public, max-age=60',
      'X-Robots-Tag': 'noindex, nofollow',
      'Access-Control-Allow-Origin': '*'
    }
  });
}

export async function onRequest(context) {
  const { request, env } = context;

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: { 'Allow': 'GET, HEAD, OPTIONS', 'Access-Control-Allow-Origin': '*' } });
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return json({ ok: false, error: 'method_not_allowed' }, 405, 'no-store');
  }

  let kvRecord = null;
  let kvError = null;
  let updatedAt = null;
  if (env && env.GDS_KV) {
    try {
      kvRecord = await env.GDS_KV.get(KV_KEY, 'json');
      if (kvRecord && typeof kvRecord === 'object') {
        updatedAt = str(kvRecord.updated_at, 40);
      }
    } catch (e) {
      kvError = 'kv_read_failed';
    }
  } else {
    kvError = 'kv_binding_missing';
  }

  let merged;
  try {
    merged = mergeCatalog(kvRecord);
  } catch (e) {
    merged = { shops: builtinCatalog(), source: 'builtin', kvCount: 0 };
  }

  const withReviews = merged.shops.filter(function (s) { return s.review_count != null; }).length;

  const body = {
    ok: true,
    catalog: KV_KEY,
    version: CATALOG_VERSION,
    source: merged.source,
    kv_error: kvError,
    updated_at: updatedAt || '2026-12-25T00:00:00Z',
    count: merged.shops.length,
    meta: {
      review_data: withReviews > 0,
      review_shops: withReviews,
      note: withReviews > 0
        ? 'Review counts and ratings come from the KV catalog record.'
        : 'No review counts or ratings yet. "Popular" is a curated editor shortlist until real review data is written to KV (shops_catalog_v1).'
    },
    neighborhoods: NEIGHBORHOODS,
    categories: CATEGORIES,
    shops: merged.shops.map(function (s, i) {
      s.order = i;
      return s;
    })
  };

  if (request.method === 'HEAD') {
    return new Response(null, { status: 200, headers: { 'Cache-Control': 'public, max-age=60', 'X-Robots-Tag': 'noindex, nofollow' } });
  }
  return json(body, 200, 'public, max-age=60');
}
'''


def js_json(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':'))


js = js.replace('__HOOD_IDS__', js_json(hood_ids))
js = js.replace('__CAT_IDS__', js_json([c['id'] for c in cats]))
js = js.replace('__NEIGHBORHOODS__', json.dumps(
    [{k: h[k] for k in ('id', 'name', 'short', 'ko', 'station', 'stationShort', 'stationKo', 'line', 'desc', 'long')} for h in hoods],
    ensure_ascii=False, indent=2))
ICON = {'color': 'palette', 'headspa': 'droplet', 'nails': 'sparkle', 'oliveyoung': 'bag', 'makeup': 'lipstick', 'photo': 'camera'}
js = js.replace('__CATEGORIES__', json.dumps(
    [{'id': c['id'], 'name': c['name'], 'short': c['short'], 'ko': c['ko'], 'duration': c['duration'],
      'booking': c['booking'], 'icon': ICON[c['id']], 'why': c['why'], 'tip': c['tip'], 'quizDesc': c['quizDesc']} for c in cats],
    ensure_ascii=False, indent=2))
js = js.replace('__SHOPS__', json.dumps(shops, ensure_ascii=False, indent=2))

open(OUT, 'w', encoding='utf-8').write(js)
print('wrote', OUT, len(js), 'bytes')
