/* ════════════════════════════════════════════════════════════════════════
   Glow Day Seoul — preview v5 (Discover-first, Airbnb Experiences tone)

   Flow: Discover (first screen = finished day course + feeds) →
         My Day (timeline + Korean DMs) with branches:
         Plan sheet (hood + duration, changes feed & My Day instantly) ·
         Discover search & category chips (self-serve, + Add to My Day) ·
         Explore 107 salons + Filter · PDP · Change-slot picker · Taxi ·
         Haetae tab. The 3-tab bar (Discover · My Day · Haetae) is always on.

   Catalog comes from GET /api/shops (KV-backed, built-in 40 fallback),
   with data.js as the last-resort fallback when the API cannot be reached.
   ════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var D = window.GDS || {};
  var I18N = window.GDS_I18N || {
    LANGS: ['en'], SHORT: { en: 'EN' }, HTML_LANG: { en: 'en' }, UI: { en: {} }, IDX: { ko: 0, zh: 1, ja: 2 },
    ui: function (k) { return k; }, note: function (n) { return n; }, station: function (s) { return s; },
    HOOD4: {}, CAT4: {}, CHIP4: {}, DUR4: {}
  };
  var LANG = 'en';
  var LANG_KEY = 'gds.lang';
  var ASSET_V = '?v=20261226b';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var ORDER_ALL = ['color', 'headspa', 'nails', 'oliveyoung', 'makeup', 'photo'];
  var ORDER_SALON = ['color', 'headspa', 'nails', 'makeup', 'photo'];
  var START_MIN = 10 * 60;
  var KEY = 'gds.v5';
  var OLD_KEYS = ['gds.v4', 'gds.karrot.v3'];
  var VIEWS = ['discover', 'day', 'explore', 'haetae'];

  var CAT_LABEL = {
    color: 'Personal colour', headspa: 'Head spa', nails: 'Gel nails',
    oliveyoung: 'Olive Young', makeup: 'Makeup', photo: 'Profile photo'
  };
  var CHIP_LABEL = {
    all: 'All', color: 'Personal colour', headspa: 'Head spa', nails: 'Nails', makeup: 'Makeup', photo: 'Photo'
  };
  var CAT_FALLBACK_DUR = { color: 75, headspa: 60, nails: 60, oliveyoung: 40, makeup: 60, photo: 45 };

  /* Day templates: categories in order + minutes before each next stop.
     gap = walk time (+ a café/lunch pause where the day has room for one). */
  var DAY_PLANS = {
    '2-3h': { label: '2–3 hours', cats: ['nails', 'headspa', 'photo'], gaps: [5, 5] },
    'half': { label: 'Half day', cats: ['color', 'headspa', 'nails'], gaps: [15, 60] },
    'full': { label: 'Full day', cats: ['color', 'headspa', 'nails', 'makeup', 'photo'], gaps: [15, 60, 15, 15] }
  };
  var DUR_SHORT = { '2-3h': '2–3 hours', 'half': 'Half day', 'full': 'Full day' };
  var STD_TITLE = { '2-3h': '3-Hour Glow', 'half': '1-Day Glow', 'full': 'Full-Day Glow' };
  var DUR_META = {
    '2-3h': { name: '2–3 hours', sub: 'Three quick stops, done before lunch' },
    'half': { name: 'Half day', sub: 'The classic glow day — colour, head spa, nails' },
    'full': { name: 'Full day', sub: 'Everything — colour, head spa, nails, makeup, photo' }
  };

  /* Theme courses shown on Discover. Each one is built from the best-rated
     salon per treatment in its neighbourhood (falling back to the curated
     default when a treatment has no rating yet). */
  var COURSES = [
    { id: 'seongsu-colour-head-spa', hood: 'seongsu', dur: 'half', title: 'Seongsu Colour & Head Spa', cats: ['color', 'headspa', 'nails'], gaps: [15, 60] },
    { id: 'hongdae-kbeauty-makeover', hood: 'hongdae', dur: 'half', title: 'Hongdae K-Beauty Makeover', cats: ['headspa', 'makeup', 'nails', 'photo'], gaps: [15, 15, 15] },
    { id: 'myeongdong-express-glow', hood: 'myeongdong', dur: '2-3h', title: 'Myeongdong Express Glow', cats: ['nails', 'headspa', 'photo'], gaps: [5, 5] },
    { id: 'gangnam-skin-glass-nail', hood: 'gangnam', dur: 'full', title: 'Gangnam Skin & Glass Nail', cats: ['color', 'headspa', 'nails', 'makeup'], gaps: [15, 60, 30] }
  ];

  var CAT_SEARCH = {
    color: 'personal color colour analysis palette draping 퍼스널컬러 个人色彩 色彩测试 色彩诊断 パーソナルカラー カラー診断',
    headspa: 'head spa scalp hair spa 두피 헤드스파 头疗 头皮护理 ヘッドスパ 頭皮 スカルプ',
    nails: 'gel nails manicure nail 네일 美甲 ネイル ジェル',
    oliveyoung: 'olive young skincare haul sunscreen 올리브영 オリーブヤング',
    makeup: 'makeup make-up make up glam 메이크업 化妆 彩妆 メイク メイクアップ',
    photo: 'photo studio portrait profile headshot 사진 촬영 写真 形象照 证件照 摄影 拍照 プロフィール写真 撮影'
  };
  var HOOD_SEARCH = {
    seongsu: 'seongsu 성수 圣水洞 聖水 ソンス',
    hongdae: 'hongdae yeonnam hongik 홍대 연남 弘大 ホンデ ヨンナム',
    myeongdong: 'myeongdong 명동 明洞 ミョンドン',
    gangnam: 'gangnam sinsa apgujeong cheongdam 강남 신사 압구정 청담 江南 新沙 狎鸥亭 清潭 カンナム シンサ アプグジョン チョンダム'
  };

  /* 1.5px line icons (categories shared by Explore, picker, top-rated, Haetae) */
  var CAT_ICON = {
    color: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3.5c3.2 4 5.5 6.6 5.5 9.9a5.5 5.5 0 0 1-11 0c0-3.3 2.3-5.9 5.5-9.9Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    headspa: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 9.5c2.7-2.2 5.3-2.2 8 0s5.3 2.2 8 0M4 14.5c2.7-2.2 5.3-2.2 8 0s5.3 2.2 8 0" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    nails: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="8" y="10.5" width="8" height="9.5" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10.5 10.5V6.5c0-.6.4-1 1-1h1c.6 0 1 .4 1 1v4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    oliveyoung: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5.5 8h13l-1 12h-11l-1-12Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M9 8V6.2a3 3 0 0 1 6 0V8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    makeup: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="8.5" y="11" width="7" height="9" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10 11V6.2l1.2-1.7h1.6L14 6.2V11" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    photo: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="3.5" y="7" width="17" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="13.5" r="3.4" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8.5 7l1.4-2.5h4.2L15.5 7" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>'
  };
  var ICON_CHECK = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12.6 9.2 16.8 19 7.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_CHEV = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9.5 5.5 16 12l-6.5 6.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3c-.3 0-.6-.1-.8-.3C7.4 16.9 3.7 13.6 3.7 9.6 3.7 6.8 5.9 4.6 8.6 4.6c1.4 0 2.6.6 3.4 1.7.8-1.1 2-1.7 3.4-1.7 2.7 0 4.9 2.2 4.9 5 0 4-3.7 7.3-7.5 10.4-.2.2-.5.3-.8.3Z" stroke-linejoin="round"/></svg>';

  /* ── state ───────────────────────────────────────────────────────────── */
  var DEFAULTS = {
    view: 'discover', hood: 'seongsu', dur: 'half', course: null, picks: {}, saved: {},
    exScope: 'hood', exCat: 'all', exSort: 'recommended', exOnline: false, exEn: false,
    exFrom: 'discover', dsCat: 'all', dsScope: 'hood'
  };
  var state = Object.assign({}, DEFAULTS);
  var exQuery = '';
  var dsQuery = '';

  function loadSaved() {
    var cur = {};
    try { cur = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { cur = {}; }
    if (!cur || !Object.keys(cur).length) {
      try {
        var old = JSON.parse(localStorage.getItem(OLD_KEYS[0]) || '{}') || {};
        if (old.hood) cur.hood = old.hood;
        if (old.dur) cur.dur = old.dur;
        if (old.picks) cur.picks = old.picks;
      } catch (e) {}
    }
    return cur;
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        hood: state.hood, dur: state.dur, course: state.course, picks: state.picks, saved: state.saved
      }));
    } catch (e) {}
  }

  /* ── catalog ─────────────────────────────────────────────────────────── */
  var CATALOG = null;
  var SHOPS = [];
  var SHOP = {};
  var HOOD = {};
  var CAT = {};
  var HOOD_ORDER = [];

  function slug(s) {
    return String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }
  function enrichVenue(v, i) {
    var booking = v.bookingUrl || null;
    return {
      id: slug(v.name), name: v.name, ko: v.ko || '', hood: v.hood, cat: v.cat,
      station: v.station || '', note: v.note || '', ig: v.ig || null, bookingUrl: booking,
      online_booking: !!booking, dm_only: !booking && !!v.ig,
      en_ok: !!v.ig || !!booking, popular: false, pop_rank: null,
      rating: null, review_count: null, photo: null, order: i
    };
  }
  function fallbackCatalog() {
    return {
      source: 'data.js',
      meta: { review_data: false },
      neighborhoods: (D.neighborhoods || []).map(function (h) {
        return { id: h.id, name: h.name, short: h.short, ko: h.ko, station: h.station, stationShort: h.station.replace(' Station', ' Stn'), stationKo: h.stationKo, line: h.line, desc: h.desc, long: h.long };
      }),
      categories: (D.categories || []).map(function (c) {
        return { id: c.id, name: c.name, short: c.short, ko: c.ko, duration: c.duration, booking: c.booking !== false, icon: 'sparkle', why: c.why || '', tip: c.tip || '', quizDesc: c.quizDesc || '' };
      }),
      shops: (D.venues || []).map(enrichVenue)
    };
  }
  function normaliseCatalog(j) {
    var shops = j.shops.map(function (s, i) {
      var booking = typeof s.bookingUrl === 'string' && /^https?:\/\//.test(s.bookingUrl) ? s.bookingUrl : null;
      return {
        id: String(s.id || slug(s.name)), name: String(s.name || ''), ko: s.ko || '', hood: s.hood, cat: s.cat,
        station: s.station || '', note: s.note || '', ig: s.ig || null, bookingUrl: booking,
        online_booking: s.online_booking === true || !!booking,
        dm_only: s.dm_only === true || (!booking && !!s.ig),
        en_ok: s.en_ok === true, popular: s.popular === true, pop_rank: s.pop_rank != null ? s.pop_rank : null,
        rating: typeof s.rating === 'number' ? s.rating : null,
        review_count: typeof s.review_count === 'number' ? s.review_count : null,
        photo: typeof s.photo === 'string' && /^https?:\/\//.test(s.photo) ? s.photo : null,
        order: i
      };
    }).filter(function (s) { return s.id && s.name; });
    return {
      source: j.source || 'api',
      meta: j.meta || {},
      neighborhoods: (j.neighborhoods || []).map(function (h) {
        return { id: h.id, name: h.name, short: h.short, ko: h.ko, station: h.station, stationShort: h.stationShort || String(h.station || '').replace(' Station', ' Stn'), stationKo: h.stationKo, line: h.line, desc: h.desc, long: h.long };
      }),
      categories: (j.categories || []).map(function (c) {
        return { id: c.id, name: c.name, short: c.short, ko: c.ko, duration: c.duration, booking: c.booking !== false, icon: c.icon || 'sparkle', why: c.why || '', tip: c.tip || '', quizDesc: c.quizDesc || '' };
      }),
      shops: shops
    };
  }
  function loadCatalog() {
    if (typeof fetch !== 'function') return Promise.resolve(fallbackCatalog());
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) { try { ctrl.abort(); } catch (e) {} } }, 4500);
    return fetch('/api/shops', { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (j) {
        clearTimeout(timer);
        if (!j || j.ok === false || !Array.isArray(j.shops) || !j.shops.length || !Array.isArray(j.neighborhoods) || !Array.isArray(j.categories)) throw new Error('bad catalog');
        return normaliseCatalog(j);
      })
      .catch(function () { clearTimeout(timer); return fallbackCatalog(); });
  }
  function setupIndex(cat) {
    CATALOG = cat;
    SHOPS = cat.shops.slice();
    SHOP = {}; HOOD = {}; CAT = {}; HOOD_ORDER = [];
    SHOPS.forEach(function (s) { SHOP[s.id] = s; });
    cat.neighborhoods.forEach(function (h) { HOOD[h.id] = h; HOOD_ORDER.push(h.id); });
    cat.categories.forEach(function (c) { CAT[c.id] = c; });
  }
  function catDur(catId) {
    var c = CAT[catId];
    return c && c.duration ? c.duration : (CAT_FALLBACK_DUR[catId] || 60);
  }
  function catShort(catId) {
    return CAT[catId] && CAT[catId].short ? CAT[catId].short : (CAT_LABEL[catId] || catId);
  }
  function catName(catId) {
    return CAT[catId] && CAT[catId].name ? CAT[catId].name : (CAT_LABEL[catId] || catId);
  }
  function hoodShops(hoodId) { return SHOPS.filter(function (s) { return s.hood === hoodId; }); }
  function listForSlot(hoodId, catId) {
    return SHOPS.filter(function (s) { return s.hood === hoodId && s.cat === catId; }).sort(function (a, b) { return a.order - b.order; });
  }
  function slotKey(hoodId, catId) { return hoodId + ':' + catId; }
  function defaultPick(hoodId, catId) {
    var list = listForSlot(hoodId, catId);
    return list.length ? list[0] : null;
  }
  function slotShop(hoodId, catId) {
    var chosenId = state.picks && state.picks[slotKey(hoodId, catId)];
    if (chosenId && SHOP[chosenId] && SHOP[chosenId].cat === catId) return SHOP[chosenId];
    return defaultPick(hoodId, catId);
  }
  function catPool(catId, excludeHood) {
    var rank = {};
    HOOD_ORDER.forEach(function (id, i) { rank[id] = i; });
    return SHOPS.filter(function (s) { return s.cat === catId && s.hood !== excludeHood; })
      .sort(function (a, b) { return (rank[a.hood] - rank[b.hood]) || (a.order - b.order); });
  }
  function inSlot(shop) {
    if (!shop) return false;
    var cur = slotShop(state.hood, shop.cat);
    return !!cur && cur.id === shop.id;
  }
  function bestRated(hoodId, catId) {
    var list = SHOPS.filter(function (s) { return s.hood === hoodId && s.cat === catId && s.rating != null; });
    if (!list.length) return null;
    list.sort(function (a, b) {
      return (b.rating - a.rating) || ((b.review_count || 0) - (a.review_count || 0)) || (a.order - b.order);
    });
    return list[0];
  }
  function coursePick(hoodId, catId) { return bestRated(hoodId, catId) || defaultPick(hoodId, catId); }
  function topRated(hoodId, n) {
    return SHOPS.filter(function (s) { return s.hood === hoodId && s.rating != null; })
      .sort(function (a, b) {
        return (b.rating - a.rating) || ((b.review_count || 0) - (a.review_count || 0)) || (a.order - b.order);
      })
      .slice(0, n || 5);
  }
  function courseById(id) {
    for (var i = 0; i < COURSES.length; i++) if (COURSES[i].id === id) return COURSES[i];
    return null;
  }

  /* ── tracking ────────────────────────────────────────────────────────── */
  var utm = (function () {
    var q = new URLSearchParams(location.search);
    var found = { source: q.get('utm_source') || '', medium: q.get('utm_medium') || '', campaign: q.get('utm_campaign') || '' };
    try {
      if (found.source || found.medium || found.campaign) sessionStorage.setItem('gds.utm', JSON.stringify(found));
      else found = JSON.parse(sessionStorage.getItem('gds.utm') || 'null') || found;
    } catch (e) {}
    return found;
  })();

  function track(name, data) {
    var payload = { event: name, ts: new Date().toISOString() };
    if (utm.source) payload.utm_source = utm.source;
    if (utm.medium) payload.utm_medium = utm.medium;
    if (utm.campaign) payload.utm_campaign = utm.campaign;
    if (data) Object.keys(data).forEach(function (k) { if (data[k] != null) payload[k] = data[k]; });
    if (navigator.webdriver) payload.qa = true;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(payload);
    var endpoint = document.documentElement.getAttribute('data-analytics-endpoint');
    if (endpoint && /^https?:$/.test(location.protocol)) {
      try {
        var body = JSON.stringify(payload);
        if (navigator.sendBeacon) navigator.sendBeacon(endpoint, new Blob([body], { type: 'application/json' }));
        else if (window.fetch) window.fetch(endpoint, { method: 'POST', body: body, headers: { 'Content-Type': 'application/json' }, keepalive: true });
      } catch (e) {}
    }
  }
  function refHost() {
    try { return document.referrer ? new URL(document.referrer).hostname.slice(0, 60) : null; } catch (e) { return null; }
  }
  var bootAt = (window.performance && performance.now) ? performance.now() : 0;
  function elapsedMs() {
    var ms = (window.performance && performance.now) ? performance.now() : Date.now();
    ms = ms - bootAt;
    return Math.max(0, Math.min(600000, Math.round(ms)));
  }
  function trackHomeView() {
    try {
      if (sessionStorage.getItem('gds.hv')) return;
      sessionStorage.setItem('gds.hv', '1');
    } catch (e) {}
    track('home_view', { ref: refHost(), path: location.pathname });
  }
  var ctaFired = false;
  function fireFirstCta(kind) {
    if (ctaFired) return;
    ctaFired = true;
    track('first_cta_click', { hood: state.hood, kind: kind, ttf_ms: elapsedMs() });
  }

  /* ── language helpers (EN · 한국어 · 中文 · 日本語) ───────────────────── */
  function langIdx() { return I18N.IDX[LANG]; }
  function T(s, vars) {
    var out = I18N.ui(s, LANG);
    if (vars) out = fill(out, vars);
    return out;
  }
  function hoodName(h) {
    if (!h) return '';
    if (LANG !== 'en' && I18N.HOOD4 && I18N.HOOD4[h.id]) return I18N.HOOD4[h.id][langIdx()];
    return h.short || h.name || h.id;
  }
  function catShortL(catId) {
    if (LANG !== 'en' && I18N.CAT4 && I18N.CAT4[catId]) return I18N.CAT4[catId].short[langIdx()];
    return catShort(catId);
  }
  function catNameL(catId) {
    if (LANG !== 'en' && I18N.CAT4 && I18N.CAT4[catId]) return I18N.CAT4[catId].name[langIdx()];
    return catName(catId);
  }
  function chipLabel(id) {
    if (LANG !== 'en' && I18N.CHIP4 && I18N.CHIP4[id]) return I18N.CHIP4[id][langIdx()];
    return CHIP_LABEL[id] || catShort(id);
  }
  function durShortL(d) {
    if (LANG !== 'en' && I18N.DUR4 && I18N.DUR4[d]) return I18N.DUR4[d].short[langIdx()];
    return DUR_SHORT[d] || 'Half day';
  }
  function durPlainL(d) {
    if (LANG !== 'en' && I18N.DUR4 && I18N.DUR4[d]) return I18N.DUR4[d].plain[langIdx()];
    return (DUR_META[d] || DUR_META.half).name.toLowerCase();
  }
  function shopName(shop) {
    if (!shop) return '';
    if (LANG === 'ko' && shop.ko) return shop.ko;
    return shop.name;
  }
  function shopAltName(shop) {
    if (!shop) return '';
    if (LANG === 'ko') return shop.ko ? shop.name : '';
    return shop.ko || '';
  }
  function stationL(s) { return s ? I18N.station(s, LANG) : ''; }
  function noteL(n) { return n ? I18N.note(n, LANG) : ''; }

  /* ── format helpers ──────────────────────────────────────────────────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function fmtTime(min) { return Math.floor(min / 60) + ':' + pad2(min % 60); }
  function isoDate(d) {
    var off = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - off).toISOString().slice(0, 10);
  }
  function koDate(iso) {
    var p = iso.split('-');
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    var wd = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
    return (+p[1]) + '월 ' + (+p[2]) + '일 (' + wd + ')';
  }
  function koTime(t) {
    var p = String(t || '11:00').split(':'), h = +p[0], min = p[1] || '00';
    var ap = h < 12 ? '오전' : '오후';
    var h12 = h % 12 === 0 ? 12 : h % 12;
    return ap + ' ' + h12 + ':' + min;
  }
  function fill(str, map) {
    return String(str).replace(/\{(\w+)\}/g, function (m, k) { return map[k] != null ? map[k] : m; });
  }
  function naverUrl(shop) {
    var hood = HOOD[shop.hood];
    return 'https://map.naver.com/p/search/' + encodeURIComponent(shop.ko + ' ' + (hood ? hood.ko : ''));
  }
  function catIconHtml(catId) {
    return CAT_ICON[catId] || CAT_ICON.color;
  }
  function rateHtml(shop, withCount) {
    if (shop.rating == null) return '';
    var s = '<span class="rate"><span class="star" aria-hidden="true">★</span> ' + esc(shop.rating.toFixed(1));
    if (withCount && shop.review_count != null) s += ' <span class="rate-count">(' + esc(fmtNum(shop.review_count)) + ')</span>';
    return s + '</span>';
  }
  function avgRateHtml(r, withCount) {
    if (!r) return '';
    var s = '<span class="rate"><span class="star" aria-hidden="true">★</span> ' + esc(r.avg.toFixed(2));
    if (withCount) s += ' <span class="rate-count">(' + esc(fmtNum(r.count)) + ')</span>';
    return s + '</span>';
  }
  function enTagHtml(shop) {
    return shop.en_ok ? '<span class="en-tag">' + esc(T('EN')) + '</span>' : '';
  }
  function tagsHtml(shop, withCount) {
    var parts = [];
    var r = rateHtml(shop, withCount);
    if (r) parts.push(r);
    var e = enTagHtml(shop);
    if (e) parts.push(e);
    return parts.join('<span class="tag-dot">·</span>');
  }
  function fmtNum(n) {
    try { return Number(n).toLocaleString('en-US'); } catch (e) { return String(n); }
  }
  function fmtDur(mins) {
    var h = Math.floor(mins / 60), m = mins % 60;
    if (LANG === 'ko') return h + '시간' + (m ? ' ' + m + '분' : '');
    if (LANG === 'zh') return h + '小时' + (m ? m + '分钟' : '');
    if (LANG === 'ja') return h + '時間' + (m ? m + '分' : '');
    return h + ' h' + (m ? ' ' + m + ' min' : '');
  }
  function fmtDurShort(mins) {
    var h = Math.floor(mins / 60), m = mins % 60;
    if (LANG === 'ko') return h + '시간' + (m ? ' ' + m + '분' : '');
    if (LANG === 'zh') { if (!m) return h + '小时'; return m === 30 ? h + '.5小时' : h + '小时' + m + '分钟'; }
    if (LANG === 'ja') return h + '時間' + (m ? m + '分' : '');
    if (!m) return h + 'h';
    if (m === 30) return h + '.5h';
    return h + 'h ' + m + 'm';
  }
  function shortName(name) {
    return String(name || '')
      .replace(/\s+(Seongsu|Hongdae|Myeongdong|Gangnam|Sinsa|Apgujeong|Yeonnam|Sinchon|Hongik Univ\.?)$/i, '')
      .trim();
  }
  function planTotals(dur) {
    var plan = DAY_PLANS[dur] || DAY_PLANS.half;
    var mins = 0;
    for (var i = 0; i < plan.cats.length; i++) {
      if (i > 0) mins += plan.gaps[i - 1] || 0;
      mins += catDur(plan.cats[i]);
    }
    return { stops: plan.cats.length, mins: mins };
  }
  function timeForCat(hoodId, catId) {
    var plan = DAY_PLANS[state.dur] || DAY_PLANS.half;
    var t = START_MIN;
    for (var i = 0; i < plan.cats.length; i++) {
      if (i > 0) t += plan.gaps[i - 1] || 15;
      if (plan.cats[i] === catId) return fmtTime(t);
      t += catDur(plan.cats[i]);
    }
    return fmtTime(START_MIN);
  }
  function dmFor(shop, timeStr, party) {
    var tpl = D.dm && D.dm[shop.cat];
    if (!tpl) return '';
    var dateIso = isoDate(new Date(Date.now() + 7 * 864e5));
    var time = timeStr || timeForCat(shop.hood, shop.cat);
    var koMap = { venue: shop.ko, venueEn: shop.name, name: '[이름]', date: koDate(dateIso), time: koTime(time), party: String(party || 1) };
    var tail = (D.comfortTail && D.comfortTail.none) ? D.comfortTail.none.ko : '';
    return fill(tpl.ko, koMap) + fill(tail, koMap);
  }

  /* ── toast + clipboard ───────────────────────────────────────────────── */
  var toastEl = $('#toast');
  var toastTimer = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    toastEl.style.animation = 'none';
    void toastEl.offsetWidth;
    toastEl.style.animation = '';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 3400);
  }
  function copy(text, okMsg) {
    function done() { toast(okMsg || T('Copied.')); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else fallback();
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '0'; ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast(T('Select the text and copy it manually.')); }
      document.body.removeChild(ta);
    }
  }

  /* ── day builder ─────────────────────────────────────────────────────── */
  function activePlan() {
    var c = state.course ? courseById(state.course) : null;
    if (c) return { cats: c.cats, gaps: c.gaps, course: c };
    var p = DAY_PLANS[state.dur] || DAY_PLANS.half;
    return { cats: p.cats, gaps: p.gaps, course: null };
  }
  function planTitle() {
    var c = state.course ? courseById(state.course) : null;
    if (c) return T(c.title);
    var hood = HOOD[state.hood] || HOOD.seongsu;
    return hoodName(hood) + ' ' + T(STD_TITLE[state.dur] || STD_TITLE.half);
  }
  function buildStops(hoodId, catIds, gaps, resolver) {
    var t = START_MIN, stops = [];
    for (var i = 0; i < catIds.length; i++) {
      var catId = catIds[i];
      if (i > 0) t += gaps[i - 1] != null ? gaps[i - 1] : 15;
      var d = catDur(catId);
      var shop = catId === 'oliveyoung' ? null : (resolver ? resolver(hoodId, catId) : slotShop(hoodId, catId));
      if (catId !== 'oliveyoung' && !shop) continue;
      stops.push({ catId: catId, shop: shop, start: t, end: t + d, dur: d });
      t += d;
    }
    return stops;
  }
  function currentStops() {
    var p = activePlan();
    return buildStops(state.hood, p.cats, p.gaps);
  }
  function buildDay(hoodId, dur) {
    var plan = DAY_PLANS[dur] || DAY_PLANS.half;
    return buildStops(hoodId, plan.cats, plan.gaps);
  }
  function dayRange(stops) {
    if (!stops.length) return '';
    return fmtTime(stops[0].start) + ' – ' + fmtTime(stops[stops.length - 1].end);
  }
  function stopsRating(stops) {
    var rs = [], rc = 0;
    stops.forEach(function (st) {
      if (st.shop && st.shop.rating != null) { rs.push(st.shop.rating); rc += st.shop.review_count || 0; }
    });
    if (!rs.length) return null;
    var avg = rs.reduce(function (a, b) { return a + b; }, 0) / rs.length;
    return { avg: avg, count: rc, n: rs.length };
  }
  function stopTimeFor(stops, catId) {
    for (var i = 0; i < stops.length; i++) if (stops[i].catId === catId) return fmtTime(stops[i].start);
    return fmtTime(START_MIN);
  }
  function allDmsText(stops) {
    var parts = [];
    var n = 0;
    stops.forEach(function (st) {
      if (!st.shop) return;
      n++;
      parts.push(n + '. ' + st.shop.name + ' · ' + fmtTime(st.start) + '\n' + dmFor(st.shop, fmtTime(st.start), 1));
    });
    return parts.join('\n\n');
  }

  /* ── splash + language switch DOM ────────────────────────────────────── */
  var splashEl = $('#splash'), splashLine = $('#splash-line');
  var langSwitch = $('#lang-switch'), langBtn = $('#lang-btn'), langMenu = $('#lang-menu'), langCurrent = $('#lang-current');
  var splashState = { visible: false, timer: null, outTimer: null };

  /* ── DOM refs ────────────────────────────────────────────────────────── */
  var siteHead = $('#site-head');
  var brandBtn = $('#brand-btn');
  var planPill = $('#plan-pill'), pillLine1 = $('#pill-line1'), pillLine2 = $('#pill-line2');
  var views = {
    discover: $('#view-discover'), day: $('#view-day'),
    explore: $('#view-explore'), haetae: $('#view-haetae')
  };
  var tabbar = $('#tabbar');
  var tabButtons = $$('.tab');

  var dsSearch = $('#ds-search'), dsClear = $('#ds-clear'), dsChips = $('#ds-chips');
  var dsResults = $('#ds-results'), dsFeed = $('#ds-feed');
  var dsResTitle = $('#ds-res-title'), dsResCount = $('#ds-res-count');
  var dsScope = $('#ds-scope'), dsScopeHood = $('#ds-scope-hood'), dsScopeAll = $('#ds-scope-all');
  var dsList = $('#ds-list'), dsEmpty = $('#ds-empty'), dsReset = $('#ds-reset');
  var heroCard = $('#hero-card'), courseRow = $('#course-row'), topTitle = $('#top-title'), topList = $('#top-list'), browseAll = $('#browse-all');

  var dayBannerImg = $('#day-banner-img'), dayKicker = $('#day-kicker'), dayTitle = $('#day-title'), dayRangeEl = $('#day-range');
  var tlList = $('#tl-list'), copyAll = $('#copy-all'), copyAllLabel = $('#copy-all-label');
  var openTaxiBtn = $('#open-taxi'), seeAllBtn = $('#see-all'), seeAllLabel = $('#see-all-label');

  var exBack = $('#ex-back'), exTitle = $('#ex-title'), exSub = $('#ex-sub');
  var exSearch = $('#ex-search'), exClear = $('#ex-clear'), exScope = $('#ex-scope');
  var exScopeHood = $('#ex-scope-hood'), exScopeAll = $('#ex-scope-all');
  var exFilter = $('#ex-filter'), exFilterLabel = $('#ex-filter-label');
  var exCount = $('#ex-count'), exList = $('#ex-list'), exEmpty = $('#ex-empty'), exReset = $('#ex-reset');

  var planBackdrop = $('#plan-backdrop'), planSheet = $('#plan-sheet'), planClose = $('#plan-close');
  var planHoods = $('#plan-hoods'), planDurs = $('#plan-durs'), planApply = $('#plan-apply');

  var pdpBackdrop = $('#pdp-backdrop'), pdpSheet = $('#pdp-sheet'), pdpBody = $('#pdp-body'), pdpClose = $('#pdp-close');
  var pickBackdrop = $('#pick-backdrop'), pickSheet = $('#pick-sheet'), pickList = $('#pick-list');
  var pickTitle = $('#pick-title'), pickSub = $('#pick-sub'), pickClose = $('#pick-close'), pickShuffle = $('#pick-shuffle');
  var taxiBackdrop = $('#taxi-backdrop'), taxiSheet = $('#taxi-sheet'), taxiStops = $('#taxi-stops'), taxiCard = $('#taxi-card');
  var taxiClose = $('#taxi-close');
  var optBackdrop = $('#opt-backdrop'), optSheet = $('#opt-sheet'), optClose = $('#opt-close');
  var optCats = $('#opt-cats'), optFlags = $('#opt-flags'), optSort = $('#opt-sort'), optApply = $('#opt-apply');
  var haetaeLog = $('#haetae-log'), haetaeQuick = $('#haetae-quick'), haetaeForm = $('#haetae-form');
  var haetaeInput = $('#haetae-input'), haetaeSend = $('#haetae-send');

  var lastFocus = null;

  /* ══ DISCOVER ══════════════════════════════════════════════════════════ */
  function renderPill() {
    if (!pillLine1 || !HOOD[state.hood]) return;
    var hood = HOOD[state.hood];
    var stops = currentStops();
    pillLine1.textContent = hoodName(hood) + ' · ' + durShortL(state.dur);
    pillLine2.textContent = T(stops.length === 1 ? '{n} stop · Edit plan' : '{n} stops · Edit plan', { n: stops.length });
  }

  function renderChips() {
    if (!dsChips) return;
    var ids = ['all'].concat(ORDER_SALON);
    dsChips.innerHTML = ids.map(function (id) {
      var on = state.dsCat === id;
      return '<button class="cat-chip' + (on ? ' is-active' : '') + '" type="button" data-chip="' + id + '" aria-pressed="' + on + '">' + esc(chipLabel(id)) + '</button>';
    }).join('');
  }

  function shopLabelShort(shop) {
    return LANG === 'ko' ? shopName(shop) : shortName(shopName(shop));
  }

  function heroStepHtml(st) {
    var name = st.shop ? shopName(st.shop) : T('Olive Young');
    return '<li class="hero-step">' +
      '<span class="hero-step-time">' + fmtTime(st.start) + '</span>' +
      '<span class="hero-step-name">' + esc(name) + '</span>' +
      '<span class="hero-step-cat">' + esc(catShortL(st.catId)) + '</span>' +
    '</li>';
  }

  function heroSaveKey() {
    return 'plan:' + state.hood + ':' + (state.course || state.dur);
  }

  function renderHero() {
    if (!heroCard || !HOOD[state.hood]) return;
    var hood = HOOD[state.hood];
    var stops = currentStops();
    var shopStops = stops.filter(function (s) { return !!s.shop; });
    var mins = stops.length ? stops[stops.length - 1].end - stops[0].start : 0;
    var names = shopStops.map(function (s) { return shopLabelShort(s.shop); }).join(' · ');
    var r = stopsRating(stops);
    var meta = [];
    if (r) meta.push(avgRateHtml(r, true));
    meta.push('<span>' + fmtDurShort(mins) + '</span>');
    meta.push('<span>' + esc(T(stops.length === 1 ? '{n} stop' : '{n} stops', { n: stops.length })) + '</span>');
    meta.push('<span>' + esc(T('Free Korean DM kit')) + '</span>');
    var saveKey = heroSaveKey();
    var savedOn = !!state.saved[saveKey];
    heroCard.innerHTML =
      '<div class="hero-media">' +
        '<img src="assets/v4-hood-' + esc(hood.id) + '.webp' + ASSET_V + '" width="560" height="700" alt="' + esc(T('{hood}, Seoul', { hood: hoodName(hood) })) + '" decoding="async" fetchpriority="high">' +
        '<button class="heart-btn' + (savedOn ? ' is-on' : '') + '" type="button" data-save="' + esc(saveKey) + '" aria-label="' + esc(T('Save this course')) + '" aria-pressed="' + savedOn + '">' + ICON_HEART + '</button>' +
      '</div>' +
      '<div class="hero-body">' +
        '<h1 class="hero-title" id="hero-title">' + esc(planTitle()) + '</h1>' +
        '<p class="hero-names">' + esc(names) + '</p>' +
        '<p class="hero-meta">' + meta.join('<span class="dot">·</span>') + '</p>' +
        '<ol class="hero-tl" aria-label="' + esc(T('Timeline preview')) + '">' + stops.map(heroStepHtml).join('') + '</ol>' +
        '<button class="btn btn-primary btn-lg btn-block hero-cta" id="hero-cta" type="button">' + esc(T('Open plan & Copy Korean DMs')) + '</button>' +
      '</div>';
  }

  function renderCourses() {
    if (!courseRow) return;
    courseRow.innerHTML = COURSES.map(function (c) {
      var hood = HOOD[c.hood] || { short: c.hood };
      var stops = buildStops(c.hood, c.cats, c.gaps, coursePick);
      var mins = stops.length ? stops[stops.length - 1].end - stops[0].start : 0;
      var r = stopsRating(stops);
      var shopStops = stops.filter(function (s) { return !!s.shop; });
      var names = shopStops.slice(0, 3).map(function (s) { return shopLabelShort(s.shop); }).join(' · ');
      if (shopStops.length > 3) names += ' +' + (shopStops.length - 3);
      var on = state.course === c.id;
      var saveKey = 'course:' + c.id;
      var savedOn = !!state.saved[saveKey];
      var meta = [];
      if (r) meta.push(avgRateHtml(r, true));
      meta.push('<span class="muted">' + esc(fmtDurShort(mins)) + '</span>');
      meta.push('<span class="muted">' + esc(T(stops.length === 1 ? '{n} stop' : '{n} stops', { n: stops.length })) + '</span>');
      var cTitle = T(c.title);
      var aria = T(stops.length === 1 ? '{title}, {n} stop, {dur} — open in My Day' : '{title}, {n} stops, {dur} — open in My Day', { title: cTitle, n: stops.length, dur: fmtDurShort(mins) });
      return '<article class="course-card' + (on ? ' is-current' : '') + '" data-course-card="' + esc(c.id) + '">' +
        '<button class="course-open" type="button" data-course="' + esc(c.id) + '" aria-label="' + esc(aria) + '">' +
          '<span class="course-media"><img src="assets/v4-hood-' + esc(c.hood) + '.webp' + ASSET_V + '" width="560" height="700" alt="' + esc(T('{hood}, Seoul', { hood: hoodName(hood) })) + '" decoding="async"></span>' +
          '<span class="course-title">' + esc(cTitle) + '</span>' +
          '<span class="course-names">' + esc(names) + '</span>' +
          '<span class="course-meta">' + meta.join('<span class="dot">·</span>') + '</span>' +
        '</button>' +
        '<button class="heart-btn' + (savedOn ? ' is-on' : '') + '" type="button" data-save="' + esc(saveKey) + '" aria-label="' + esc(T('Save this course')) + '" aria-pressed="' + savedOn + '">' + ICON_HEART + '</button>' +
      '</article>';
    }).join('');
  }

  function renderTop() {
    if (!topTitle || !topList) return;
    var hood = HOOD[state.hood];
    topTitle.textContent = T('Top-rated in {hood}', { hood: hoodName(hood) });
    topList.innerHTML = topRated(hood.id, 5).map(function (s) {
      var ico = s.photo
        ? '<img src="' + esc(s.photo) + '" alt="" width="46" height="46">'
        : catIconHtml(s.cat);
      return '<li class="top-item"><button class="top-row" type="button" data-open="' + esc(s.id) + '" aria-haspopup="dialog" aria-label="' + esc(T('{name}, {cat} — open details', { name: shopName(s), cat: catShortL(s.cat) })) + '">' +
        '<span class="top-ico"' + (s.photo ? '' : ' aria-hidden="true"') + '>' + ico + '</span>' +
        '<span class="top-body">' +
          '<span class="top-name">' + esc(shopName(s)) + '</span>' +
          '<span class="top-meta">' + esc(catShortL(s.cat) + (s.station ? ' · ' + stationL(s.station) : '')) + '</span>' +
        '</span>' +
        '<span class="top-rate"><span class="rate"><span class="star" aria-hidden="true">★</span> ' + esc(s.rating.toFixed(1)) + '</span>' +
          (s.review_count != null ? '<span class="top-rev">(' + fmtNum(s.review_count) + ')</span>' : '') + '</span>' +
      '</button></li>';
    }).join('');
    if (browseAll) browseAll.innerHTML = esc(T('Browse all {n} salons', { n: SHOPS.length })) + ' <span aria-hidden="true">→</span>';
  }

  /* ── Discover search + chips (self-serve) ────────────────────────────── */
  function isBrowsing() { return dsQuery.trim().length > 0 || state.dsCat !== 'all'; }

  function searchHay(s) {
    return [s.name, s.ko, s.station, stationL(s.station), I18N.station(s.station, 'ko'), I18N.station(s.station, 'zh'), I18N.station(s.station, 'ja'),
      s.note, noteL(s.note), s.ig || '', CAT_SEARCH[s.cat] || '', HOOD_SEARCH[s.hood] || '',
      s.en_ok ? 'en ok english 영어 가능 英语服务 英語対応' : '', s.online_booking ? 'online booking book' : '', s.dm_only ? 'ig dm only dm' : ''].join(' ').toLowerCase();
  }
  function popScore(s) {
    if (s.rating != null && s.review_count != null) return 100000 + s.rating * Math.log(1 + s.review_count) * 1000;
    if (s.popular) return 1000 - (s.pop_rank || 99);
    return 0;
  }
  function recScore(s) { return (s.popular ? 3 : 0) + (s.en_ok ? 2 : 0) + (s.online_booking ? 1 : 0) + (s.ig ? 1 : 0); }
  function sortShops(list, sort) {
    var arr = list.slice();
    if (sort === 'az') arr.sort(function (a, b) { return a.name.localeCompare(b.name); });
    else if (sort === 'popular') arr.sort(function (a, b) { return (popScore(b) - popScore(a)) || (recScore(b) - recScore(a)) || (a.order - b.order); });
    else arr.sort(function (a, b) { return (recScore(b) - recScore(a)) || (popScore(b) - popScore(a)) || (a.order - b.order); });
    return arr;
  }
  function dsMatches(scope) {
    var q = (dsQuery || '').trim().toLowerCase();
    var tokens = q ? q.split(/\s+/) : [];
    var list = SHOPS.filter(function (s) {
      if (scope === 'hood' && s.hood !== state.hood) return false;
      if (state.dsCat !== 'all' && s.cat !== state.dsCat) return false;
      if (tokens.length) {
        var hay = searchHay(s);
        for (var i = 0; i < tokens.length; i++) if (hay.indexOf(tokens[i]) < 0) return false;
      }
      return true;
    });
    return sortShops(list, 'popular');
  }
  function dsResultRow(s) {
    var hood = HOOD[s.hood] || { short: s.hood };
    var meta = catShortL(s.cat) + (s.station ? ' · ' + stationL(s.station) : '') + (state.dsScope === 'all' ? ' · ' + hoodName(hood) : '');
    var cur = slotShop(state.hood, s.cat);
    var inDay = activePlan().cats.indexOf(s.cat) > -1 && !!cur && cur.id === s.id;
    var tags = tagsHtml(s, true);
    return '<li class="ds-row">' +
      '<button class="ds-row-main" type="button" data-open="' + esc(s.id) + '" aria-haspopup="dialog" aria-label="' + esc(T('{name}, {cat} — open details', { name: shopName(s), cat: catShortL(s.cat) })) + '">' +
        '<span class="ex-ico"' + (s.photo ? '' : ' aria-hidden="true"') + '>' + (s.photo ? '<img class="ex-photo" src="' + esc(s.photo) + '" alt="" width="40" height="40">' : catIconHtml(s.cat)) + '</span>' +
        '<span class="ex-body">' +
          '<span class="ex-name">' + esc(shopName(s)) + '</span>' +
          '<span class="ex-meta">' + esc(meta) + '</span>' +
          (tags ? '<span class="ex-tags">' + tags + '</span>' : '') +
        '</span>' +
      '</button>' +
      '<button class="ds-add' + (inDay ? ' is-in' : '') + '" type="button" data-add="' + esc(s.id) + '" aria-pressed="' + (inDay ? 'true' : 'false') + '">' + esc(inDay ? T('In My Day') : T('+ Add')) + '</button>' +
    '</li>';
  }
  function dsResultTitle() {
    var parts = [];
    if (state.dsCat !== 'all') parts.push(chipLabel(state.dsCat));
    if (dsQuery.trim()) parts.push('“' + dsQuery.trim() + '”');
    return parts.length ? parts.join(' · ') : T('Salons');
  }
  function renderDiscoverResults() {
    var hood = HOOD[state.hood];
    var list = dsMatches(state.dsScope);
    if (!list.length && state.dsScope === 'hood') {
      var alt = dsMatches('all');
      if (alt.length) { state.dsScope = 'all'; list = alt; }
    }
    dsScopeHood.textContent = hoodName(hood);
    dsScopeAll.textContent = T('All Seoul');
    $$('.ex-tab', dsScope).forEach(function (b) {
      var on = b.getAttribute('data-dsscope') === state.dsScope;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    dsResTitle.textContent = dsResultTitle();
    dsResCount.textContent = state.dsScope === 'all'
      ? T(list.length === 1 ? '{n} salon across Seoul' : '{n} salons across Seoul', { n: list.length })
      : T(list.length === 1 ? '{n} salon in {hood}' : '{n} salons in {hood}', { n: list.length, hood: hoodName(hood) });
    if (dsClear) dsClear.hidden = !dsQuery;
    if (!list.length) {
      dsList.innerHTML = '';
      dsEmpty.hidden = false;
    } else {
      dsEmpty.hidden = true;
      dsList.innerHTML = list.map(dsResultRow).join('');
    }
  }

  function renderDiscover() {
    if (!HOOD[state.hood]) return;
    renderPill();
    renderChips();
    var browsing = isBrowsing();
    if (dsFeed) dsFeed.hidden = browsing;
    if (dsResults) dsResults.hidden = !browsing;
    if (browsing) { renderDiscoverResults(); return; }
    renderHero();
    renderCourses();
    renderTop();
  }

  function openHeroPlan() {
    fireFirstCta('hero');
    var stops = currentStops();
    track('plan_built', {
      hood: state.hood, duration: state.dur, stops: stops.length,
      services: stops.map(function (s) { return s.catId; }).filter(function (c) { return c !== 'oliveyoung'; }),
      course: state.course || undefined
    });
    showView('day');
  }

  function applyCourseState(c) {
    state.hood = c.hood; state.dur = c.dur; state.course = c.id;
    c.cats.forEach(function (catId) {
      var s = bestRated(c.hood, catId);
      if (s) state.picks[slotKey(c.hood, catId)] = s.id;
      else delete state.picks[slotKey(c.hood, catId)];
    });
  }
  function openCourse(id) {
    var c = courseById(id);
    if (!c || !HOOD[c.hood]) return;
    applyCourseState(c);
    save();
    fireFirstCta('course');
    var stops = currentStops();
    track('plan_built', {
      hood: state.hood, duration: state.dur, stops: stops.length,
      services: c.cats.filter(function (x) { return x !== 'oliveyoung'; }),
      course: c.id
    });
    refreshAll();
    showView('day');
  }

  function addShopToDay(shopId, src) {
    var shop = SHOP[shopId];
    if (!shop) return;
    var plan = activePlan();
    var inPlan = plan.cats.indexOf(shop.cat) > -1;
    var switched = false;
    if (!inPlan) { state.dur = 'full'; state.course = null; switched = true; }
    state.picks[slotKey(state.hood, shop.cat)] = shop.id;
    save();
    var stops = currentStops();
    var time = stopTimeFor(stops, shop.cat);
    refreshAll();
    toast(switched
      ? T('Switched to Full day — added {name} at {time}', { name: shopName(shop), time: time })
      : T('Added to My Day — {name} at {time}', { name: shopName(shop), time: time }));
    track('timeline_pick', { hood: state.hood, cat: shop.cat, name: shop.name, kind: src || 'discover' });
  }

  function toggleSave(key) {
    if (state.saved[key]) delete state.saved[key];
    else state.saved[key] = 1;
    save();
    return !!state.saved[key];
  }

  /* ══ MY DAY ════════════════════════════════════════════════════════════ */
  function stopCardHtml(st) {
    if (st.catId === 'oliveyoung' || !st.shop) {
      var hood = HOOD[state.hood] || { short: 'Seoul', ko: '서울' };
      return '<li class="tl-item"><button class="stop-card" type="button" data-open-oy="1" aria-haspopup="dialog" aria-label="' + esc(T('Olive Young — open details')) + '">' +
        '<span class="stop-time">' + fmtTime(st.start) + '<span class="stop-dur">' + esc(T('{n} min', { n: st.dur })) + '</span></span>' +
        '<span class="stop-body">' +
          '<span class="stop-name">' + esc(T('Olive Young')) + '</span>' +
          '<span class="stop-meta">' + esc(T('Skincare run · {hood}', { hood: hoodName(hood) })) + '</span>' +
        '</span>' +
        '<span class="stop-go" aria-hidden="true">' + ICON_CHEV + '</span>' +
      '</button></li>';
    }
    var shop = st.shop;
    var r = rateHtml(shop, true);
    var e = enTagHtml(shop);
    var metaLine = esc(catShortL(shop.cat) + (shop.station ? ' · ' + stationL(shop.station) : '')) + (e && !r ? ' · ' + e : '');
    var tags = r ? (r + (e ? '<span class="tag-dot">·</span>' + e : '')) : '';
    return '<li class="tl-item"><button class="stop-card" type="button" data-open="' + esc(shop.id) + '" aria-haspopup="dialog" aria-label="' + esc(T('{name}, {cat} at {time} — open details', { name: shopName(shop), cat: catShortL(shop.cat), time: fmtTime(st.start) })) + '">' +
      '<span class="stop-time">' + fmtTime(st.start) + '<span class="stop-dur">' + esc(T('{n} min', { n: st.dur })) + '</span></span>' +
      '<span class="stop-body">' +
        '<span class="stop-name">' + esc(shopName(shop)) + '</span>' +
        '<span class="stop-meta">' + metaLine + '</span>' +
        (tags ? '<span class="stop-tags">' + tags + '</span>' : '') +
      '</span>' +
      '<span class="stop-go" aria-hidden="true">' + ICON_CHEV + '</span>' +
    '</button></li>';
  }
  function renderDay() {
    if (!tlList || !HOOD[state.hood]) return;
    var hood = HOOD[state.hood];
    var stops = currentStops();
    var shopStops = stops.filter(function (s) { return !!s.shop; });
    if (dayBannerImg) {
      dayBannerImg.src = 'assets/v4-hood-' + hood.id + '.webp' + ASSET_V;
      dayBannerImg.alt = T('{hood}, Seoul', { hood: hoodName(hood) });
    }
    if (dayKicker) dayKicker.textContent = hoodName(hood) + ' · ' + durShortL(state.dur);
    dayTitle.textContent = planTitle();
    dayRangeEl.textContent = T(stops.length === 1 ? '{n} stop · {range}' : '{n} stops · {range}', { n: stops.length, range: dayRange(stops) });
    tlList.innerHTML = stops.map(stopCardHtml).join('');
    copyAllLabel.textContent = T('Copy all {n} Korean DMs', { n: shopStops.length });
    seeAllLabel.textContent = T('Browse all {n} in {hood}', { n: hoodShops(hood.id).length, hood: hoodName(hood) });
    copyAll.setAttribute('data-count', String(shopStops.length));
    renderPill();
  }
  function copyAllDms() {
    var stops = currentStops();
    var text = allDmsText(stops);
    if (!text) return;
    var n = stops.filter(function (s) { return !!s.shop; }).length;
    copy(text, T('All {n} Korean DMs copied — swap [이름] for your name', { n: n }));
    track('dm_copied', { hood: state.hood, kind: 'day' });
  }

  /* ══ PLAN SHEET (hood + duration, instant) ═════════════════════════════ */
  function renderPlanSheet() {
    if (!planHoods || !HOOD[state.hood]) return;
    planHoods.innerHTML = HOOD_ORDER.map(function (id) {
      var h = HOOD[id];
      var on = state.hood === id;
      return '<button class="plan-hood" type="button" role="radio" aria-checked="' + on + '" data-plan-hood="' + esc(id) + '" aria-label="' + esc(T('{name}, {n} salons', { name: hoodName(h), n: hoodShops(id).length })) + '">' +
        '<span class="plan-hood-img">' +
          '<img src="assets/v4-hood-' + esc(id) + '.webp' + ASSET_V + '" width="560" height="700" alt="" decoding="async">' +
          '<span class="plan-hood-name">' + esc(hoodName(h)) + '</span>' +
          '<span class="plan-hood-check" aria-hidden="true">' + (on ? ICON_CHECK : '') + '</span>' +
        '</span>' +
      '</button>';
    }).join('');
    planDurs.innerHTML = ['2-3h', 'half', 'full'].map(function (d) {
      var on = state.dur === d;
      var tot = planTotals(d);
      return '<button class="plan-dur" type="button" role="radio" aria-checked="' + on + '" data-plan-dur="' + d + '">' +
        '<span class="plan-dur-copy">' +
          '<span class="plan-dur-name">' + esc(durShortL(d)) + (d === 'half' ? '<span class="plan-dur-tag">' + esc(T('Popular')) + '</span>' : '') + '</span>' +
          '<span class="plan-dur-sub">' + esc(T(tot.stops === 1 ? '{n} stop · {dur}' : '{n} stops · {dur}', { n: tot.stops, dur: fmtDur(tot.mins) })) + '</span>' +
        '</span>' +
        '<span class="plan-dur-check" aria-hidden="true">' + (on ? ICON_CHECK : '') + '</span>' +
      '</button>';
    }).join('');
    planApply.textContent = T('See my {hood} · {dur} plan', { hood: hoodName(HOOD[state.hood]), dur: durShortL(state.dur) });
  }
  function openPlanSheet() {
    renderPlanSheet();
    lastFocus = document.activeElement;
    planBackdrop.hidden = false;
    syncSheetScroll();
    try { planSheet.focus({ preventScroll: true }); } catch (e) {}
    track('plan_sheet_open', { hood: state.hood, duration: state.dur });
  }
  function closePlanSheet() {
    if (!planBackdrop || planBackdrop.hidden) return;
    planBackdrop.hidden = true;
    syncSheetScroll();
    restoreFocus();
  }
  function setPlanHood(id) {
    if (!HOOD[id]) return;
    if (state.hood === id && !state.course) return;
    state.hood = id;
    state.course = null;
    save();
    refreshAll();
    renderPlanSheet();
    track('plan_change', { hood: id, duration: state.dur, kind: 'hood' });
  }
  function setPlanDur(d) {
    if (!DAY_PLANS[d]) return;
    if (state.dur === d && !state.course) return;
    state.dur = d;
    state.course = null;
    save();
    refreshAll();
    renderPlanSheet();
    track('plan_change', { hood: state.hood, duration: d, kind: 'duration' });
  }
  function confirmPlanSheet() {
    fireFirstCta('sheet');
    var stops = currentStops();
    track('plan_built', {
      hood: state.hood, duration: state.dur, stops: stops.length,
      services: stops.map(function (s) { return s.catId; }).filter(function (c) { return c !== 'oliveyoung'; }),
      course: state.course || undefined
    });
    closePlanSheet();
    showView('day');
  }

  /* ══ EXPLORE (all 107) ═════════════════════════════════════════════════ */
  function exploreResults() {
    var q = (exQuery || '').trim().toLowerCase();
    var tokens = q ? q.split(/\s+/) : [];
    var list = SHOPS.filter(function (s) {
      if (state.exScope === 'hood' && s.hood !== state.hood) return false;
      if (state.exCat !== 'all' && s.cat !== state.exCat) return false;
      if (state.exOnline && !s.online_booking) return false;
      if (state.exEn && !s.en_ok) return false;
      if (tokens.length) {
        var hay = searchHay(s);
        for (var i = 0; i < tokens.length; i++) if (hay.indexOf(tokens[i]) < 0) return false;
      }
      return true;
    });
    return sortShops(list, state.exSort);
  }
  function exRowHtml(shop) {
    var hood = HOOD[shop.hood] || { short: shop.hood };
    var meta = (state.exScope === 'all' ? hoodName(hood) + ' · ' : '') + catShortL(shop.cat) + (shop.station ? ' · ' + stationL(shop.station) : '');
    var tags = tagsHtml(shop, true);
    var ico = shop.photo
      ? '<span class="ex-ico"><img class="ex-photo" src="' + esc(shop.photo) + '" alt="" width="40" height="40" loading="lazy"></span>'
      : '<span class="ex-ico" aria-hidden="true">' + catIconHtml(shop.cat) + '</span>';
    return '<li class="ex-row"><button class="ex-row-btn" type="button" data-open="' + esc(shop.id) + '" aria-haspopup="dialog" aria-label="' + esc(T('{name}, {cat} in {hood} — open details', { name: shopName(shop), cat: catShortL(shop.cat), hood: hoodName(hood) })) + '">' +
      ico +
      '<span class="ex-body">' +
        '<span class="ex-name">' + esc(shopName(shop)) + '</span>' +
        '<span class="ex-meta">' + esc(meta) + '</span>' +
        (tags ? '<span class="ex-tags">' + tags + '</span>' : '') +
      '</span>' +
    '</button></li>';
  }
  function filterCount() { return exploreResults().length; }
  function renderExplore() {
    if (!exList || !HOOD[state.hood]) return;
    var hood = HOOD[state.hood];
    exTitle.textContent = state.exScope === 'all' ? T('All Seoul salons') : T('{hood} salons', { hood: hoodName(hood) });
    exSub.textContent = state.exScope === 'all'
      ? T('{n} salons across four neighbourhoods', { n: SHOPS.length })
      : T('{n} in {hood} · {total} across Seoul', { n: hoodShops(hood.id).length, hood: hoodName(hood), total: SHOPS.length });
    exScopeHood.textContent = hoodName(hood);
    exScopeAll.textContent = T('All Seoul');
    $$('.ex-tab', exScope).forEach(function (b) {
      var on = b.getAttribute('data-scope') === state.exScope;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    var list = exploreResults();
    exCount.textContent = T(list.length === 1 ? '{n} salon' : '{n} salons', { n: list.length });
    var filterCountNow = (state.exCat !== 'all' ? 1 : 0) + (state.exOnline ? 1 : 0) + (state.exEn ? 1 : 0);
    var filtersOn = filterCountNow > 0 || state.exSort !== 'recommended';
    exFilter.classList.toggle('is-on', filtersOn);
    exFilterLabel.textContent = filterCountNow ? T('Filter · {n}', { n: filterCountNow }) : T('Filter');
    if (!list.length) {
      exList.innerHTML = '';
      exEmpty.hidden = false;
    } else {
      exEmpty.hidden = true;
      exList.innerHTML = list.map(exRowHtml).join('');
    }
  }

  /* ── Filter sheet (Explore) ──────────────────────────────────────────── */
  function renderOptions() {
    if (!optCats) return;
    var cats = [{ id: 'all', label: T('All') }].concat(ORDER_SALON.map(function (c) { return { id: c, label: catShortL(c) }; }));
    optCats.innerHTML = cats.map(function (c) {
      return '<button class="opt-chip" type="button" data-opt-cat="' + c.id + '" aria-pressed="' + (state.exCat === c.id ? 'true' : 'false') + '">' + esc(c.label) + '</button>';
    }).join('');
    $$('.opt-chip', optFlags).forEach(function (b) {
      var f = b.getAttribute('data-flag');
      var on = (f === 'online' && state.exOnline) || (f === 'en' && state.exEn);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $$('.opt-chip', optSort).forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-sort') === state.exSort ? 'true' : 'false');
    });
    optApply.textContent = T('Show {n} salons', { n: filterCount() });
  }
  function openOptions() {
    renderOptions();
    lastFocus = document.activeElement;
    optBackdrop.hidden = false;
    syncSheetScroll();
    try { optSheet.focus({ preventScroll: true }); } catch (e) {}
    track('more_options_open', { filter: 'open' });
  }
  function closeOptions() {
    if (!optBackdrop || optBackdrop.hidden) return;
    optBackdrop.hidden = true;
    syncSheetScroll();
    restoreFocus();
  }

  /* ══ PDP bottom sheet ══════════════════════════════════════════════════ */
  var pdpShopId = null;
  var pdpFrom = 'day';

  function pdpHtml(shop) {
    var hood = HOOD[shop.hood] || { short: shop.hood, stationKo: '', station: shop.station };
    var dm = dmFor(shop, null, 1);
    var links = [];
    if (shop.bookingUrl) links.push('<a href="' + esc(shop.bookingUrl) + '" target="_blank" rel="noopener" data-action="book" data-shop="' + esc(shop.id) + '">' + esc(T('Book')) + '</a>');
    if (shop.ig) links.push('<a href="https://ig.me/m/' + encodeURIComponent(shop.ig) + '" target="_blank" rel="noopener" data-action="ig" data-shop="' + esc(shop.id) + '">' + esc(T('Instagram')) + '</a>');
    links.push('<a href="' + esc(naverUrl(shop)) + '" target="_blank" rel="noopener" data-action="map" data-shop="' + esc(shop.id) + '">' + esc(T('Map')) + '</a>');
    var isIn = inSlot(shop);
    var changeLabel = (isIn && shop.hood === state.hood) ? T('Change this slot') : T('Put this in My Day');
    var pdpTags = tagsHtml(shop, true);
    var altName = shopAltName(shop);
    return '<p class="pdp-kicker">' + esc(T('{cat} · {min} min', { cat: catNameL(shop.cat), min: catDur(shop.cat) })) + '</p>' +
      '<h2 class="pdp-name" id="pdp-name">' + esc(shopName(shop)) + '</h2>' +
      (altName ? '<p class="pdp-ko">' + esc(altName) + '</p>' : '') +
      '<p class="pdp-meta">' + esc(hoodName(hood)) + (shop.station ? ' · ' + esc(stationL(shop.station)) : '') + '</p>' +
      (pdpTags ? '<p class="pdp-tags">' + pdpTags + '</p>' : '') +
      '<div class="pdp-facts"><span class="pdp-fact-k">' + esc(T('Price')) + '</span><span class="pdp-fact-v">' + esc(T('Quoted in DM')) + '</span></div>' +
      '<p class="pdp-note">' + esc(noteL(shop.note)) + '</p>' +
      '<div class="dm-box">' +
        '<p class="dm-head">' + esc(T('Korean DM')) + '</p>' +
        '<p class="dm-text">' + esc(dm) + '</p>' +
        '<p class="dm-note">' + esc(T('Replace [이름] with your name. The date is set for next week.')) + '</p>' +
      '</div>' +
      '<button class="btn btn-primary btn-lg btn-block pdp-cta" type="button" data-action="dm" data-shop="' + esc(shop.id) + '" data-src="pdp">' + esc(T('Copy Korean DM')) + '</button>' +
      '<div class="pdp-links">' + links.join('<span class="sep" aria-hidden="true">·</span>') + '</div>' +
      '<button class="pdp-change" type="button" data-action="change-slot" data-shop="' + esc(shop.id) + '" data-cat="' + esc(shop.cat) + '" data-hood="' + esc(shop.hood) + '">' + esc(changeLabel) + ' →</button>' +
      '<p class="pdp-foot">' + esc(T('Planner only — the salon quotes its own price in the DM.')) + '</p>';
  }
  function openPdp(id, from) {
    var shop = SHOP[id];
    if (!shop) return;
    pdpShopId = id;
    pdpFrom = from || state.view;
    pdpBody.innerHTML = pdpHtml(shop);
    lastFocus = document.activeElement;
    pdpBackdrop.hidden = false;
    syncSheetScroll();
    try { pdpSheet.focus({ preventScroll: true }); } catch (e) {}
    pdpBody.scrollTop = 0;
    track('shop_click', { name: shop.name, hood: shop.hood, cat: shop.cat, kind: 'card' });
    track('shop_view', { name: shop.name, hood: shop.hood, cat: shop.cat });
  }
  function closePdp() {
    if (!pdpBackdrop || pdpBackdrop.hidden) return;
    pdpBackdrop.hidden = true;
    pdpShopId = null;
    syncSheetScroll();
    restoreFocus();
  }
  function openOyPdp() {
    var hoodId = state.hood;
    var hood = HOOD[hoodId];
    if (!hood) return;
    var tip = (CAT.oliveyoung && CAT.oliveyoung.tip) ? CAT.oliveyoung.tip : 'Bring your passport for the tax refund at the counter.';
    pdpShopId = 'oliveyoung:' + hoodId;
    pdpFrom = 'day';
    pdpBody.innerHTML = '<p class="pdp-kicker">' + esc(T('{cat} · {min} min', { cat: T('Olive Young'), min: catDur('oliveyoung') })) + '</p>' +
      '<h2 class="pdp-name" id="pdp-name">' + esc(T('Olive Young')) + '</h2>' +
      '<p class="pdp-ko">' + (LANG === 'ko' ? 'Olive Young' : '올리브영') + '</p>' +
      '<p class="pdp-meta">' + esc(hoodName(hood)) + ' · ' + esc(T('Nearest store')) + '</p>' +
      '<div class="pdp-facts"><span class="pdp-fact-k">' + esc(T('Booking')) + '</span><span class="pdp-fact-v">' + esc(T('No booking needed')) + '</span></div>' +
      '<p class="pdp-note">' + esc(T(tip)) + '</p>' +
      '<a class="btn btn-primary btn-lg btn-block pdp-cta" href="https://map.naver.com/p/search/' + encodeURIComponent('올리브영 ' + hood.ko) + '" target="_blank" rel="noopener" data-action="oymap" data-hood="' + esc(hoodId) + '">' + esc(T('Open in Map')) + '</a>' +
      '<p class="pdp-foot">' + esc(T('Skincare run — nothing you buy here needs washing off.')) + '</p>';
    lastFocus = document.activeElement;
    pdpBackdrop.hidden = false;
    syncSheetScroll();
    try { pdpSheet.focus({ preventScroll: true }); } catch (e) {}
    pdpBody.scrollTop = 0;
    track('shop_view', { name: 'Olive Young', hood: hoodId, cat: 'oliveyoung' });
  }

  /* ── Change-slot picker ──────────────────────────────────────────────── */
  var picker = { hoodId: null, catId: null };

  function pickRowHtml(shop, current) {
    var hood = HOOD[shop.hood] || { short: shop.hood, stationKo: '' };
    var active = !!current && current.id === shop.id;
    var tags = tagsHtml(shop, true);
    var st = stationL(shop.station || '');
    return '<button class="pick-row' + (active ? ' is-active' : '') + '" type="button" role="radio" aria-checked="' + active + '" data-pick="' + esc(shop.id) + '">' +
      '<span class="pick-ico" aria-hidden="true">' + catIconHtml(shop.cat) + '</span>' +
      '<span class="pick-copy">' +
        '<span class="pick-name">' + esc(shopName(shop)) + '</span>' +
        '<span class="pick-meta">' + esc(hoodName(hood)) + ' · ' + esc(st) + (tags ? ' · ' + tags : '') + '</span>' +
      '</span>' +
      '<span class="pick-check" aria-hidden="true">' + (active ? ICON_CHECK : '') + '</span>' +
    '</button>';
  }
  function renderPicker() {
    var hoodId = picker.hoodId, catId = picker.catId;
    var hood = HOOD[hoodId];
    if (!hood || !CAT[catId]) return;
    var current = slotShop(hoodId, catId);
    var here = listForSlot(hoodId, catId);
    var elsewhere = catPool(catId, hoodId);
    var stops = (hoodId === state.hood) ? currentStops() : buildDay(hoodId, state.dur);
    var time = stopTimeFor(stops, catId);
    var catLabel = catShortL(catId);
    if (LANG === 'en') catLabel = catLabel.toLowerCase();
    pickTitle.textContent = T('Change {cat}', { cat: catLabel });
    pickSub.textContent = T('Your {time} slot — pick another salon, the rest of your day stays.', { time: time });
    pickList.innerHTML =
      '<p class="pick-group"><span>' + esc(T('In {hood}', { hood: hoodName(hood) })) + '</span><span>' + here.length + '</span></p>' +
      here.map(function (s) { return pickRowHtml(s, current); }).join('') +
      (elsewhere.length ? '<p class="pick-group"><span>' + esc(T('Other neighbourhoods')) + '</span><span>' + elsewhere.length + '</span></p>' +
      elsewhere.map(function (s) { return pickRowHtml(s, current); }).join('') : '');
  }
  function openPicker(hoodId, catId) {
    if (!HOOD[hoodId] || !CAT[catId]) return;
    picker.hoodId = hoodId; picker.catId = catId;
    renderPicker();
    lastFocus = document.activeElement;
    pickBackdrop.hidden = false;
    syncSheetScroll();
    try { pickSheet.focus({ preventScroll: true }); } catch (e) {}
    track('timeline_picker_open', { hood: hoodId, cat: catId });
  }
  function closePicker() {
    if (!pickBackdrop || pickBackdrop.hidden) return;
    pickBackdrop.hidden = true;
    syncSheetScroll();
    restoreFocus();
  }
  function pickSalon(shopId) {
    var shop = SHOP[shopId];
    if (!shop || !picker.hoodId || !picker.catId) return;
    var hoodId = picker.hoodId, catId = picker.catId;
    state.picks[slotKey(hoodId, catId)] = shop.id;
    save();
    refreshAll();
    renderPicker();
    var stops = (hoodId === state.hood) ? currentStops() : buildDay(hoodId, state.dur);
    var time = stopTimeFor(stops, catId);
    closePicker();
    toast(T('My Day updated — {name} at {time}', { name: shopName(shop), time: time }));
    track('timeline_pick', { hood: hoodId, cat: catId, name: shop.name, kind: 'picker' });
    refreshPdpIfOpen();
  }
  function shuffleSlot() {
    var hoodId = picker.hoodId, catId = picker.catId;
    if (!hoodId || !catId) return;
    var all = listForSlot(hoodId, catId).concat(catPool(catId, hoodId));
    if (all.length < 2) { toast(T('No other salon to shuffle to yet.')); return; }
    var cur = slotShop(hoodId, catId);
    var others = all.filter(function (s) { return !cur || s.id !== cur.id; });
    var pick = others[Math.floor(Math.random() * others.length)];
    state.picks[slotKey(hoodId, catId)] = pick.id;
    save();
    refreshAll();
    renderPicker();
    toast(T('Shuffled — {name}', { name: shopName(pick) }));
    track('timeline_pick', { hood: hoodId, cat: catId, name: pick.name, kind: 'picker' });
  }
  function refreshPdpIfOpen() {
    if (!pdpBackdrop || pdpBackdrop.hidden || !pdpShopId || !SHOP[pdpShopId]) return;
    pdpBody.innerHTML = pdpHtml(SHOP[pdpShopId]);
  }

  /* ── Taxi sheet ──────────────────────────────────────────────────────── */
  var taxiKey = null;
  function koNameSize(ko) {
    var n = String(ko || '').replace(/\s/g, '').length;
    return n <= 4 ? 'is-xl' : (n <= 6 ? 'is-lg' : 'is-md');
  }
  function renderTaxi() {
    if (!taxiCard) return;
    var hood = HOOD[state.hood] || HOOD.seongsu;
    var stops = currentStops().filter(function (s) { return !!s.shop; });
    var shop = taxiKey && SHOP[taxiKey] ? SHOP[taxiKey] : null;
    if (shop && !stops.some(function (st) { return st.shop.id === shop.id; })) shop = null;
    if (!shop && stops.length) shop = stops[0].shop;
    if (!stops.length || !shop) { taxiCard.innerHTML = ''; taxiStops.innerHTML = ''; return; }
    taxiStops.innerHTML = stops.map(function (st) {
      var active = st.shop.id === shop.id;
      return '<button class="stop-chip' + (active ? ' is-active' : '') + '" type="button" data-tshop="' + esc(st.shop.id) + '" aria-pressed="' + active + '">' +
        '<span>' + fmtTime(st.start) + '</span> ' + esc(catShortL(st.catId)) +
      '</button>';
    }).join('');
    var shopHood = HOOD[shop.hood] || hood;
    taxiCard.innerHTML =
      '<p class="taxi-lead">' + esc((D.ko && D.ko.driver && D.ko.driver.lead) || '기사님, 여기로 가주세요.') + '</p>' +
      '<p class="taxi-name ' + koNameSize(shop.ko) + '">' + esc(shop.ko) + '</p>' +
      '<p class="taxi-station">' + esc(shopHood.stationKo + ' ' + ((D.ko && D.ko.driver && D.ko.driver.near) || '근처')) + '</p>' +
      '<p class="taxi-en">' + esc(shopName(shop)) + ' · ' + esc(hoodName(shopHood)) + ' · ' + esc(catShortL(shop.cat)) + '</p>';
  }
  function openTaxi() {
    taxiKey = null;
    renderTaxi();
    lastFocus = document.activeElement;
    taxiBackdrop.hidden = false;
    syncSheetScroll();
    try { taxiSheet.focus({ preventScroll: true }); } catch (e) {}
    var stops = currentStops().filter(function (s) { return !!s.shop; });
    if (stops.length) track('driver_card_opened', { name: stops[0].shop.name, hood: state.hood });
  }
  function closeTaxi() {
    if (!taxiBackdrop || taxiBackdrop.hidden) return;
    taxiBackdrop.hidden = true;
    syncSheetScroll();
    restoreFocus();
  }

  /* ══ HAETAE ════════════════════════════════════════════════════════════ */
  function quickItems() { return [T('Seongsu · 4 hours'), T('Hongdae · half day'), T('Skincare only')]; }
  var haetae = { started: false, plan: null, busy: false };

  var CAT_WORDS = [
    ['color', ['personal color', 'personal colour', 'colour analysis', 'color analysis', 'color test', 'colour test', 'palette', 'draping', '퍼스널컬러', '퍼컬', '컬러', '个人色彩', '色彩诊断', '色彩测试', 'パーソナルカラー', 'カラー診断', 'イエベ', 'ブルベ']],
    ['headspa', ['head spa', 'headspa', 'scalp', 'hair spa', 'skincare', 'skin care', '두피', '헤드스파', '스킨케어', '头疗', '头皮护理', '头皮', '护肤', 'ヘッドスパ', '頭皮', 'スカルプ', 'スキンケア']],
    ['nails', ['nails', 'nail', 'gel', 'manicure', '네일', '美甲', 'ネイル', 'ジェル']],
    ['oliveyoung', ['olive young', 'oliveyoung', 'sunscreen', '올리브영', 'オリーブヤング']],
    ['makeup', ['makeup', 'make-up', 'make up', 'glam', '메이크업', '化妆', '彩妆', 'メイク', 'メイクアップ']],
    ['photo', ['photo', 'photos', 'portrait', 'headshot', 'profile shot', 'profile photo', '프로필', '촬영', '사진', '写真', '形象照', '证件照', '摄影', '拍照', 'プロフィール写真', '撮影']]
  ];
  var HOOD_WORDS = [
    ['seongsu', ['seongsu', 'seong-su', '성수', '圣水', '聖水', 'ソンス']],
    ['hongdae', ['hongdae', 'hongik', 'yeonnam', '홍대', '연남', '弘大', 'ホンデ', 'ヨンナム']],
    ['myeongdong', ['myeongdong', 'myeong-dong', '명동', '明洞', 'ミョンドン']],
    ['gangnam', ['gangnam', 'sinsa', 'apgujeong', 'cheongdam', '강남', '신사', '압구정', '청담', '江南', '新沙', '狎鸥亭', '清潭', 'カンナム', 'シンサ', 'アプグジョン', 'チョンダム']]
  ];
  function hasPhrase(s, phrase) {
    if (/[^\x00-\x7f]/.test(phrase)) return s.indexOf(phrase) > -1;
    var re = new RegExp('(^|[^a-z0-9])' + phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z0-9]|$)');
    return re.test(s);
  }
  function parseQuery(raw) {
    var s = ' ' + String(raw || '').toLowerCase().replace(/[?!.,]/g, ' ').replace(/\s+/g, ' ') + ' ';
    var out = { hood: null, cats: [], hours: null, wantsDm: false, text: s };
    HOOD_WORDS.forEach(function (pair) {
      if (out.hood) return;
      for (var i = 0; i < pair[1].length; i++) if (hasPhrase(s, pair[1][i])) { out.hood = pair[0]; return; }
    });
    CAT_WORDS.forEach(function (pair) {
      for (var i = 0; i < pair[1].length; i++) {
        if (hasPhrase(s, pair[1][i])) { if (out.cats.indexOf(pair[0]) < 0) out.cats.push(pair[0]); break; }
      }
    });
    var m = s.match(/\b(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h)\b/) || s.match(/(\d+(?:\.\d+)?)\s*(?:시간|小时|小時|時間)/);
    if (m) out.hours = Math.max(0.5, Math.min(parseFloat(m[1]), 12));
    else if (/\bhalf a day\b|\bhalf day\b|\bhalf-day\b|반나절|半天|半日/.test(s)) out.hours = 4;
    else if (/\bfull day\b|\ball day\b|하루\s?종일|하루\s?내내|全天|一天|終日|1日/.test(s)) out.hours = 8;
    else if (/\bquick\b|\bbrief\b|\bshort\b|짧게|금방|간단/.test(s)) out.hours = 2;
    out.wantsDm = /\b(?:write|draft|copy|prepare|make|need|ready)\b.{0,26}\b(?:dm|direct message|message|text|korean)\b/.test(s) ||
      /\bkorean\s+(?:dm|message|text)\b/.test(s) || /\bdm\s+(?:for|to)\b/.test(s);
    return out;
  }
  function haetaeDurFromHours(h) {
    if (!h) return null;
    if (h <= 3) return '2-3h';
    if (h <= 5) return 'half';
    return 'full';
  }
  function buildHaetaePlan(p) {
    var hoodId = (p.hood && HOOD[p.hood]) ? p.hood : (HOOD[state.hood] ? state.hood : 'seongsu');
    var skincareOnly = /\bskincare\b|\bskin care\b|스킨케어|护肤|スキンケア/.test(p.text) && p.cats.indexOf('headspa') > -1 && p.cats.length === 1;
    var durKey = haetaeDurFromHours(p.hours) || state.dur || 'half';
    var cats;
    if (skincareOnly) {
      cats = ['headspa', 'oliveyoung'];
    } else if (p.cats.length) {
      cats = ORDER_ALL.filter(function (c) { return p.cats.indexOf(c) > -1; });
      var want = durKey === 'full' ? 5 : 3;
      ORDER_ALL.forEach(function (c) {
        if (cats.length < want && cats.indexOf(c) < 0) cats.push(c);
      });
      cats = cats.slice(0, want);
      cats = ORDER_ALL.filter(function (c) { return cats.indexOf(c) > -1; });
    } else {
      cats = DAY_PLANS[durKey].cats.slice();
    }
    var gaps;
    if (cats.length >= 5) gaps = [15, 60, 15, 15];
    else if (cats.length === 4) gaps = [15, 45, 15];
    else if (cats.length === 3) gaps = [15, 60];
    else if (cats.length === 2) gaps = [15];
    else gaps = [];
    var stops = buildStops(hoodId, cats, gaps);
    return { hoodId: hoodId, durKey: durKey, cats: cats, stops: stops };
  }
  function chatStopHtml(st) {
    if (st.catId === 'oliveyoung' || !st.shop) {
      return '<div class="chat-stop">' +
        '<span class="chat-time">' + fmtTime(st.start) + '</span>' +
        '<span class="chat-stop-copy"><span class="chat-stop-name">' + esc(T('Olive Young')) + '</span><span class="chat-stop-meta">' + esc(T('Skincare run')) + '</span></span>' +
      '</div>';
    }
    var shop = st.shop;
    var hood = HOOD[shop.hood] || { short: shop.hood };
    return '<div class="chat-stop">' +
      '<span class="chat-time">' + fmtTime(st.start) + '</span>' +
      '<span class="chat-stop-copy"><span class="chat-stop-name">' + esc(shopName(shop)) + '</span>' +
      '<span class="chat-stop-meta">' + esc(catShortL(shop.cat)) + ' · ' + esc(hoodName(hood)) + ' · ' + esc(stationL(shop.station || '')) + '</span></span>' +
    '</div>';
  }
  function haetaeRespond(raw) {
    var p = parseQuery(raw);
    var hasSignal = !!(p.hood || p.cats.length || p.hours || p.wantsDm);
    track('haetae_prompt', { kind: p.wantsDm ? 'dm' : (p.hours ? 'hours' : (p.cats.length ? 'category' : (p.hood ? 'hood' : 'other'))) });
    if (!hasSignal) {
      return '<p>' + T('Tell me a neighbourhood and how long you have — for example “Seongsu, 4 hours”.') + '</p>';
    }
    var plan = buildHaetaePlan(p);
    haetae.plan = plan;
    var hood = HOOD[plan.hoodId];
    var durLabel = durPlainL(plan.durKey);
    var stops = plan.stops;
    var shopStops = stops.filter(function (s) { return !!s.shop; });
    var first = shopStops[0] ? shopStops[0].shop : null;
    track('plan_built', {
      hood: plan.hoodId, duration: plan.durKey, stops: stops.length,
      services: stops.map(function (s) { return s.catId; }).filter(function (c) { return c !== 'oliveyoung'; })
    });
    if (!stops.length || !first) {
      return '<p>' + T('I couldn’t find salons for that in <strong>{hood}</strong> yet. Try “Seongsu · half day” or another treatment.', { hood: hoodName(hood) }) + '</p>';
    }
    var lead;
    if (p.wantsDm && !p.cats.length && !p.hours && !p.hood) {
      lead = T('Here’s a Korean DM for <strong>{name}</strong> ({hood}).', { name: shopName(first), hood: hoodName(hood) });
    } else {
      lead = T(stops.length === 1 ? '<strong>{hood} · {dur}</strong> — {n} stop, {range}:' : '<strong>{hood} · {dur}</strong> — {n} stops, {range}:', { hood: hoodName(hood), dur: durLabel, n: stops.length, range: dayRange(stops) });
    }
    var html = '<p>' + lead + '</p>' +
      '<div class="chat-plan">' + stops.map(chatStopHtml).join('') + '</div>' +
      '<div class="dm-box">' +
        '<p class="dm-head">' + esc(T('Korean DM · {name} · {time}', { name: shopName(first), time: fmtTime(stops[0].start) })) + '</p>' +
        '<p class="dm-text">' + esc(dmFor(first, fmtTime(stops[0].start), 1)) + '</p>' +
        '<p class="dm-note">' + esc(T('Replace [이름] with your name. The date is set for next week.')) + '</p>' +
      '</div>' +
      '<div class="chat-actions">' +
        '<button class="btn btn-sm btn-primary" type="button" data-action="dm" data-shop="' + esc(first.id) + '" data-src="haetae" data-time="' + fmtTime(stops[0].start) + '">' + esc(T('Copy Korean DM')) + '</button>' +
        '<button class="btn btn-sm btn-soft" type="button" data-action="add-plan">' + esc(T('Add to My Day')) + '</button>' +
      '</div>';
    return html;
  }
  function scrollLog() { try { haetaeLog.scrollTop = haetaeLog.scrollHeight; } catch (e) {} }
  function appendUser(text) {
    var el = document.createElement('div');
    el.className = 'msg-user';
    el.textContent = text;
    haetaeLog.appendChild(el);
    scrollLog();
  }
  function appendBot(html) {
    var wrap = document.createElement('div');
    wrap.className = 'msg-bot';
    var img = document.createElement('img');
    img.className = 'msg-bot-avatar'; img.src = 'assets/haetae-avatar.webp' + ASSET_V; img.width = 32; img.height = 32; img.alt = '';
    var body = document.createElement('div');
    body.className = 'msg-bot-body';
    body.innerHTML = html;
    wrap.appendChild(img); wrap.appendChild(body);
    haetaeLog.appendChild(wrap);
    scrollLog();
  }
  function renderQuick(list) {
    if (!haetaeQuick) return;
    var items = (list && list.length) ? list : quickItems();
    haetaeQuick.innerHTML = items.map(function (q) {
      return '<button class="chip" type="button" data-ask="' + esc(q) + '">' + esc(q) + '</button>';
    }).join('');
  }
  function startChat() {
    if (haetae.started) return;
    haetae.started = true;
    appendBot('<p>' + T('Hi, I’m Haetae. Tell me where you’re staying and how long you have.') + '</p>');
    renderQuick(quickItems());
  }
  function askHaetae(text) {
    var q = String(text || '').trim();
    if (!q || haetae.busy) return;
    if (!haetae.started) startChat();
    appendUser(q);
    haetaeInput.value = '';
    haetaeSend.disabled = true;
    var res = haetaeRespond(q);
    appendBot(res);
    renderQuick(quickItems());
  }
  function addHaetaePlanToDay() {
    var plan = haetae.plan;
    if (!plan || !plan.stops || !plan.stops.length) { toast(T('Ask Haetae for a plan first.')); return; }
    state.hood = plan.hoodId;
    state.dur = plan.durKey;
    state.course = null;
    var applied = 0;
    plan.stops.forEach(function (st) {
      if (st.shop) { state.picks[slotKey(plan.hoodId, st.catId)] = st.shop.id; applied++; }
    });
    save();
    refreshAll();
    showView('day');
    toast(T(applied === 1 ? 'Added to My Day — {n} stop' : 'Added to My Day — {n} stops', { n: applied }));
    if (applied) track('timeline_pick', { hood: plan.hoodId, cat: plan.stops[0].catId, name: plan.stops[0].shop ? plan.stops[0].shop.name : '', kind: 'haetae' });
  }

  /* ── sheets: shared scroll lock / focus ──────────────────────────────── */
  function anySheetOpen() {
    return [planBackdrop, pdpBackdrop, pickBackdrop, taxiBackdrop, optBackdrop].some(function (b) { return b && !b.hidden; });
  }
  function syncSheetScroll() {
    var anyOpen = anySheetOpen();
    document.body.style.overflow = anyOpen ? 'hidden' : '';
    document.body.classList.toggle('sheet-open', anyOpen);
  }
  function restoreFocus() {
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }

  /* ── view switching ──────────────────────────────────────────────────── */
  function applyView() {
    var v = state.view;
    VIEWS.forEach(function (name) {
      if (views[name]) views[name].hidden = name !== v;
    });
    document.body.setAttribute('data-view', v);
    if (tabbar) tabbar.hidden = false;
    var activeTab = v === 'explore' ? (state.exFrom === 'day' ? 'day' : 'discover') : v;
    tabButtons.forEach(function (b) {
      var on = b.getAttribute('data-tab') === activeTab;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    if (v === 'discover') { renderDiscover(); trackHomeView(); }
    else if (v === 'day') renderDay();
    else if (v === 'explore') renderExplore();
    else if (v === 'haetae') { if (!haetae.started) startChat(); scrollLog(); }
    renderPill();
  }
  function showView(v, opts) {
    if (VIEWS.indexOf(v) < 0) v = 'discover';
    var prev = state.view;
    state.view = v;
    syncUrl();
    applyView();
    if (!opts || !opts.noScroll) { try { window.scrollTo(0, 0); } catch (e) {} }
    if (prev !== v) {
      if (v === 'day') track('view_switch', { kind: 'day' });
      else if (v === 'explore') track('explore_open', { hood: state.hood });
      else if (v === 'haetae') track('haetae_open', { kind: 'tab' });
    }
  }
  function syncUrl() {
    try {
      var u = new URL(location.href);
      if (state.view === 'discover') u.searchParams.delete('view'); else u.searchParams.set('view', state.view);
      u.searchParams.set('hood', state.hood);
      if (state.view === 'day') u.searchParams.set('dur', state.dur); else u.searchParams.delete('dur');
      if (state.course) u.searchParams.set('course', state.course); else u.searchParams.delete('course');
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    } catch (e) {}
  }
  function openExplore(opts) {
    state.exFrom = (opts && opts.from) || 'discover';
    state.exScope = (opts && opts.scope) || 'hood';
    state.exCat = 'all'; state.exOnline = false; state.exEn = false; state.exSort = 'recommended';
    exQuery = '';
    if (exSearch) exSearch.value = '';
    if (exClear) exClear.hidden = true;
    showView('explore');
  }
  function refreshAll() {
    renderPill();
    renderDiscover();
    renderDay();
    if (state.view === 'explore') renderExplore();
  }

  /* ── events ──────────────────────────────────────────────────────────── */
  function handleAction(t, e) {
    var action = t.getAttribute('data-action');
    var shopId = t.getAttribute('data-shop');
    var shop = shopId ? SHOP[shopId] : null;
    if (action === 'dm' && shop) {
      e.preventDefault();
      var time = t.getAttribute('data-time') || null;
      var src = t.getAttribute('data-src') || 'pdp';
      copy(dmFor(shop, time, 1), T('Korean DM copied — swap [이름] for your name'));
      track('dm_copied', { name: shop.name, hood: shop.hood, cat: shop.cat, kind: src });
      return;
    }
    if (action === 'add-plan') { e.preventDefault(); addHaetaePlanToDay(); return; }
    if (action === 'change-slot') {
      e.preventDefault();
      var catId = t.getAttribute('data-cat');
      var hoodId = t.getAttribute('data-hood') || state.hood;
      if (shop && inSlot(shop) && shop.hood === state.hood) {
        closePdp();
        openPicker(state.hood, catId);
      } else if (shop) {
        closePdp();
        addShopToDay(shop.id, state.view === 'explore' ? 'explore' : 'discover');
      } else {
        closePdp();
        openPicker(hoodId, catId);
      }
      return;
    }
    if (shop && (action === 'book' || action === 'ig' || action === 'map')) {
      track('shop_click', { name: shop.name, hood: shop.hood, cat: shop.cat, kind: action });
      return;
    }
    if (action === 'oymap') {
      track('shop_click', { kind: 'map_oy', hood: t.getAttribute('data-hood') || state.hood });
      return;
    }
  }

  function bindEvents() {
    brandBtn.addEventListener('click', function () { showView('discover'); });
    window.addEventListener('scroll', function () {
      if (siteHead) siteHead.classList.toggle('is-scrolled', (window.scrollY || 0) > 4);
    }, { passive: true });

    // plan pill → plan sheet
    planPill.addEventListener('click', openPlanSheet);
    planClose.addEventListener('click', closePlanSheet);
    planBackdrop.addEventListener('click', function (e) { if (e.target === planBackdrop) closePlanSheet(); });
    planHoods.addEventListener('click', function (e) {
      var b = e.target.closest('[data-plan-hood]');
      if (b) setPlanHood(b.getAttribute('data-plan-hood'));
    });
    planDurs.addEventListener('click', function (e) {
      var b = e.target.closest('[data-plan-dur]');
      if (b) setPlanDur(b.getAttribute('data-plan-dur'));
    });
    planApply.addEventListener('click', confirmPlanSheet);

    // bottom tabs — always visible
    tabButtons.forEach(function (b) {
      b.addEventListener('click', function () {
        var tab = b.getAttribute('data-tab');
        if (tab === 'discover') { showView('discover'); return; }
        if (tab === 'day') { showView('day'); return; }
        if (tab === 'haetae') showView('haetae');
      });
    });
    tabbar.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      var i = tabButtons.indexOf(document.activeElement);
      if (i < 0) return;
      e.preventDefault();
      var next = tabButtons[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabButtons.length) % tabButtons.length];
      next.focus();
      next.click();
    });

    // Discover: chips + search + scope
    dsChips.addEventListener('click', function (e) {
      var c = e.target.closest('[data-chip]');
      if (!c) return;
      var id = c.getAttribute('data-chip');
      state.dsCat = id;
      state.dsScope = 'hood';
      renderDiscover();
      track('search_used', { kind: 'chip:' + id });
    });
    var dsTimer = null, dsLastTracked = '';
    dsSearch.addEventListener('input', function () {
      dsQuery = dsSearch.value;
      clearTimeout(dsTimer);
      dsTimer = setTimeout(function () {
        renderDiscover();
        var q = dsQuery.trim().toLowerCase();
        if (q.length >= 2 && q !== dsLastTracked) { dsLastTracked = q; track('search_used', { kind: 'discover' }); }
      }, 140);
    });
    dsSearch.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); dsSearch.blur(); } });
    dsClear.addEventListener('click', function () {
      dsQuery = ''; dsSearch.value = ''; state.dsScope = 'hood';
      renderDiscover(); dsSearch.focus();
    });
    dsScope.addEventListener('click', function (e) {
      var b = e.target.closest('[data-dsscope]');
      if (!b) return;
      state.dsScope = b.getAttribute('data-dsscope');
      renderDiscover();
    });
    dsReset.addEventListener('click', function () {
      dsQuery = ''; dsSearch.value = ''; state.dsCat = 'all'; state.dsScope = 'hood';
      renderDiscover();
    });
    browseAll.addEventListener('click', function () { openExplore({ scope: 'all', from: 'discover' }); });

    // My Day
    copyAll.addEventListener('click', copyAllDms);
    openTaxiBtn.addEventListener('click', openTaxi);
    seeAllBtn.addEventListener('click', function () { openExplore({ scope: 'hood', from: 'day' }); });

    // Explore
    exBack.addEventListener('click', function () { showView(state.exFrom === 'day' ? 'day' : 'discover'); });
    exScope.addEventListener('click', function (e) {
      var b = e.target.closest('.ex-tab');
      if (!b) return;
      state.exScope = b.getAttribute('data-scope');
      renderExplore();
    });
    var searchTimer = null, lastTracked = '';
    exSearch.addEventListener('input', function () {
      exQuery = exSearch.value;
      exClear.hidden = !exQuery;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {
        renderExplore();
        var q = exQuery.trim().toLowerCase();
        if (q.length >= 2 && q !== lastTracked) { lastTracked = q; track('search_used', { kind: state.exCat }); }
      }, 140);
    });
    exSearch.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); exSearch.blur(); } });
    exClear.addEventListener('click', function () { exQuery = ''; exSearch.value = ''; exClear.hidden = true; renderExplore(); exSearch.focus(); });
    exReset.addEventListener('click', function () {
      exQuery = ''; state.exCat = 'all'; state.exOnline = false; state.exEn = false; state.exSort = 'recommended';
      exSearch.value = ''; exClear.hidden = true;
      renderExplore();
    });
    exFilter.addEventListener('click', openOptions);

    // options sheet
    optClose.addEventListener('click', closeOptions);
    optBackdrop.addEventListener('click', function (e) { if (e.target === optBackdrop) closeOptions(); });
    optCats.addEventListener('click', function (e) {
      var c = e.target.closest('[data-opt-cat]');
      if (!c) return;
      state.exCat = c.getAttribute('data-opt-cat');
      renderOptions(); renderExplore();
      track('more_options_open', { filter: 'cat:' + state.exCat });
    });
    optFlags.addEventListener('click', function (e) {
      var c = e.target.closest('[data-flag]');
      if (!c) return;
      var f = c.getAttribute('data-flag');
      if (f === 'online') state.exOnline = !state.exOnline;
      if (f === 'en') state.exEn = !state.exEn;
      renderOptions(); renderExplore();
      track('more_options_open', { filter: f + ':' + (f === 'online' ? state.exOnline : state.exEn) });
    });
    optSort.addEventListener('click', function (e) {
      var c = e.target.closest('[data-sort]');
      if (!c) return;
      state.exSort = c.getAttribute('data-sort');
      renderOptions(); renderExplore();
    });
    optApply.addEventListener('click', closeOptions);

    // delegated taps: add / course / save / hero CTA / actions / open PDP
    document.addEventListener('click', function (e) {
      if (!e.target || !e.target.closest) return;
      if (!e.target.closest('#lang-switch')) closeLangMenu();
      var heroBtn = e.target.closest('#hero-cta');
      if (heroBtn) { openHeroPlan(); return; }
      var add = e.target.closest('[data-add]');
      if (add) { addShopToDay(add.getAttribute('data-add'), 'discover'); return; }
      var course = e.target.closest('[data-course]');
      if (course) { openCourse(course.getAttribute('data-course')); return; }
      var saveBtn = e.target.closest('[data-save]');
      if (saveBtn) {
        var on = toggleSave(saveBtn.getAttribute('data-save'));
        saveBtn.classList.toggle('is-on', on);
        saveBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
        return;
      }
      var t = e.target.closest('[data-action]');
      if (t) { handleAction(t, e); return; }
      var open = e.target.closest('[data-open]');
      if (open) { openPdp(open.getAttribute('data-open'), state.view); return; }
      var oy = e.target.closest('[data-open-oy]');
      if (oy) { openOyPdp(); return; }
    });

    // PDP
    pdpClose.addEventListener('click', closePdp);
    pdpBackdrop.addEventListener('click', function (e) { if (e.target === pdpBackdrop) closePdp(); });

    // picker
    pickClose.addEventListener('click', closePicker);
    pickShuffle.addEventListener('click', shuffleSlot);
    pickBackdrop.addEventListener('click', function (e) { if (e.target === pickBackdrop) closePicker(); });
    pickList.addEventListener('click', function (e) {
      var row = e.target.closest('[data-pick]');
      if (row) pickSalon(row.getAttribute('data-pick'));
    });

    // taxi
    taxiClose.addEventListener('click', closeTaxi);
    taxiBackdrop.addEventListener('click', function (e) { if (e.target === taxiBackdrop) closeTaxi(); });
    taxiStops.addEventListener('click', function (e) {
      var chip = e.target.closest('[data-tshop]');
      if (!chip) return;
      taxiKey = chip.getAttribute('data-tshop');
      renderTaxi();
      var shop = SHOP[taxiKey];
      if (shop) track('driver_card_opened', { name: shop.name, hood: shop.hood });
    });

    // haetae
    haetaeForm.addEventListener('submit', function (e) { e.preventDefault(); askHaetae(haetaeInput.value); });
    haetaeInput.addEventListener('input', function () { haetaeSend.disabled = !haetaeInput.value.trim(); });
    haetaeQuick.addEventListener('click', function (e) {
      var a = e.target.closest('[data-ask]');
      if (a) askHaetae(a.getAttribute('data-ask'));
    });

    // language switch (header pill → listbox)
    if (langBtn && langMenu) {
      langBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (langMenu.hidden) openLangMenu(); else closeLangMenu();
      });
      langMenu.addEventListener('click', function (e) {
        var o = e.target.closest('[data-lang]');
        if (!o) return;
        closeLangMenu();
        setLang(o.getAttribute('data-lang'));
        try { langBtn.focus({ preventScroll: true }); } catch (err) {}
      });
      langMenu.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        var opts = $$('.lang-opt', langMenu);
        var i = opts.indexOf(document.activeElement);
        if (i < 0) return;
        e.preventDefault();
        var n = (i + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length;
        opts[n].focus();
      });
    }
    if (splashEl) splashEl.addEventListener('click', dismissSplash);

    // keyboard
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (splashState.visible) dismissSplash();
        closeLangMenu();
        closePlanSheet(); closeOptions(); closeTaxi(); closePicker(); closePdp();
      }
    });
  }

  /* ── language switch + splash ────────────────────────────────────────── */
  function detectLang() {
    var params = new URLSearchParams(location.search);
    var q = (params.get('lang') || '').toLowerCase();
    if (q === 'zh-cn' || q === 'zh-hans' || q === 'cn') q = 'zh';
    if (q === 'ja-jp') q = 'ja';
    if (q === 'ko-kr') q = 'ko';
    if (I18N.LANGS.indexOf(q) > -1) {
      try { localStorage.setItem(LANG_KEY, q); } catch (e) {}
      return q;
    }
    try {
      var s = localStorage.getItem(LANG_KEY);
      if (I18N.LANGS.indexOf(s) > -1) return s;
    } catch (e) {}
    return 'en';
  }
  function applyStaticI18n() {
    $$('[data-i18n]').forEach(function (el) { el.textContent = T(el.getAttribute('data-i18n')); });
    $$('[data-i18n-ph]').forEach(function (el) { el.setAttribute('placeholder', T(el.getAttribute('data-i18n-ph'))); });
    $$('[data-i18n-aria]').forEach(function (el) { el.setAttribute('aria-label', T(el.getAttribute('data-i18n-aria'))); });
    document.documentElement.setAttribute('lang', (I18N.HTML_LANG && I18N.HTML_LANG[LANG]) || 'en');
    document.title = T('Glow Day Seoul — Seoul K-beauty day planner');
  }
  function updateLangUi() {
    var short = (I18N.SHORT && I18N.SHORT[LANG]) || 'EN';
    if (langCurrent) langCurrent.textContent = short;
    if (langBtn) langBtn.setAttribute('aria-label', T('Language') + ' · ' + short);
    $$('.lang-opt').forEach(function (b) {
      var on = b.getAttribute('data-lang') === LANG;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }
  function openLangMenu() {
    if (!langMenu) return;
    langMenu.hidden = false;
    langBtn.setAttribute('aria-expanded', 'true');
    if (siteHead) siteHead.classList.add('lang-open');
    var cur = langMenu.querySelector('.lang-opt[aria-selected="true"]') || langMenu.querySelector('.lang-opt');
    if (cur) { try { cur.focus({ preventScroll: true }); } catch (e) {} }
  }
  function closeLangMenu() {
    if (!langMenu || langMenu.hidden) return;
    langMenu.hidden = true;
    if (langBtn) langBtn.setAttribute('aria-expanded', 'false');
    if (siteHead) siteHead.classList.remove('lang-open');
  }
  function syncLangUrl() {
    try {
      var u = new URL(location.href);
      if (LANG === 'en') u.searchParams.delete('lang'); else u.searchParams.set('lang', LANG);
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    } catch (e) {}
  }
  function setLang(lang) {
    if (I18N.LANGS.indexOf(lang) < 0) lang = 'en';
    var changed = lang !== LANG;
    LANG = lang;
    window.__GDS_LANG__ = LANG;
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
    applyStaticI18n();
    updateLangUi();
    syncLangUrl();
    if (!changed) return;
    if (splashLine) splashLine.textContent = T('Your Seoul glow day starts here.');
    if (haetaeLog) haetaeLog.innerHTML = '';
    if (haetaeQuick) haetaeQuick.innerHTML = '';
    haetae.started = false; haetae.plan = null;
    refreshAll();
    if (state.view === 'explore') renderExplore();
    if (state.view === 'haetae') startChat();
    refreshPdpIfOpen();
    track('lang_switch', { lang: lang });
  }

  function cookieSeen(key) {
    return ('; ' + document.cookie).indexOf('; ' + key + '=1') > -1;
  }
  function showSplashIfNeeded() {
    if (!splashEl) return;
    var params = new URLSearchParams(location.search);
    var force = params.get('splash') === '1';
    if (!force && cookieSeen('gds_seen_splash')) return;
    if (splashLine) splashLine.textContent = T('Your Seoul glow day starts here.');
    splashEl.hidden = false;
    splashEl.classList.remove('is-out');
    document.body.classList.add('splash-open');
    splashState.visible = true;
    clearTimeout(splashState.timer); clearTimeout(splashState.outTimer);
    splashState.timer = setTimeout(dismissSplash, 1200);
  }
  function dismissSplash() {
    if (!splashState.visible || !splashEl) return;
    splashState.visible = false;
    clearTimeout(splashState.timer);
    try { document.cookie = 'gds_seen_splash=1; max-age=86400; path=/'; } catch (e) {}
    splashEl.classList.add('is-out');
    clearTimeout(splashState.outTimer);
    splashState.outTimer = setTimeout(function () {
      splashEl.hidden = true;
      document.body.classList.remove('splash-open');
    }, 320);
  }

  /* ── initial state ───────────────────────────────────────────────────── */
  function readInitialState() {
    var saved = loadSaved();
    Object.keys(DEFAULTS).forEach(function (k) {
      if (saved[k] != null && typeof saved[k] === typeof DEFAULTS[k]) state[k] = saved[k];
    });
    if (!state.picks || typeof state.picks !== 'object') state.picks = {};
    if (!state.saved || typeof state.saved !== 'object') state.saved = {};
    state.view = 'discover';
    state.exScope = 'hood'; state.exCat = 'all'; state.exSort = 'recommended'; state.exOnline = false; state.exEn = false;
    state.exFrom = 'discover'; state.dsCat = 'all'; state.dsScope = 'hood';

    if (!HOOD[state.hood]) state.hood = 'seongsu';
    if (!DAY_PLANS[state.dur]) state.dur = 'half';
    if (state.course && !courseById(state.course)) state.course = null;

    var params = new URLSearchParams(location.search);
    var c = params.get('course');
    if (c && courseById(c)) applyCourseState(courseById(c));

    var h = params.get('hood');
    if (h && HOOD[h] && state.hood !== h) { state.course = null; state.hood = h; }
    var d = params.get('dur');
    if (d && DAY_PLANS[d] && state.dur !== d) { state.course = null; state.dur = d; }

    var v = params.get('view');
    if (v === 'home') v = 'discover';
    if (v === 'duration') v = 'day';
    if (v && VIEWS.indexOf(v) > -1) state.view = v;
  }

  function boot() {
    LANG = detectLang();
    window.__GDS_LANG__ = LANG;
    applyStaticI18n();
    updateLangUi();
    bindEvents();
    showSplashIfNeeded();
    loadCatalog().then(function (cat) {
      setupIndex(cat);
      readInitialState();
      applyView();
      window.__GDS_READY__ = true;
      window.__GDS_CATALOG_SOURCE__ = cat.source;
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
