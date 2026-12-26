/* ════════════════════════════════════════════════════════════════════════
   Glow Day Seoul — preview v6.2
   4 tabs: Home · Search · My Plan · Settings

   Home     Modular route builder — a horizontal region-chip rail (Seoul-wide
            + four main neighbourhoods + focused areas derived from KV
            stations + expanding areas), treatment module switches (tap the
            card to open the salon sheet, tap the round mark to toggle),
            time-ordered step cards with one-tap shop swaps, sticky save CTA.
   Search   All 107 salons from GET /api/shops (KV) — search, hood chips,
            category chips, sort/filter sheet, PDP bottom sheet with
            "+ Add to My Plan".
   My Plan  Saved route — remove / swap shops, copy every Korean DM (or one
            at a time), and open the Korean taxi card for the driver.
   Settings Language (EN · KO · ZH · JA), Seoul Beauty Guide, service info
            and data sources.

   Catalog comes from GET /api/shops (KV-backed, built-in 40 fallback),
   with data.js as the last-resort fallback when the API cannot be reached.
   ════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var D = window.GDS || {};
  var I18N = window.GDS_I18N || {
    LANGS: ['en'], SHORT: { en: 'EN' }, HTML_LANG: { en: 'en' }, UI: { en: {} }, IDX: { ko: 0, zh: 1, ja: 2 },
    ui: function (k) { return k; }, note: function (n) { return n; }, station: function (s) { return s; },
    HOOD4: {}, CAT4: {}, CHIP4: {}, DUR4: {}, REGION4: {}
  };
  var LANG = 'en';
  var LANG_KEY = 'gds.lang';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var MOD_ORDER = ['color', 'headspa', 'nails', 'makeup', 'photo'];
  var DEFAULT_MODS = ['color', 'headspa', 'nails'];
  /* Each treatment has a guide from the splash artwork. */
  var GUIDE = { color: 'cat', headspa: 'mandu', nails: 'haetae', makeup: 'cat', photo: 'jar' };
  var START_MIN = 10 * 60;
  var GAP_WALK = 15;
  var GAP_BREAK = 60;
  var KEY = 'gds.v6';
  var OLD_KEYS = ['gds.v5'];
  var VIEWS = ['home', 'search', 'plan', 'settings'];

  var MOD_LABEL = {
    color: 'Personal color', headspa: 'Head spa', nails: 'Nails',
    makeup: 'Makeup', photo: 'Profile photo'
  };
  var CHIP_LABEL = {
    all: 'All', color: 'Personal color', headspa: 'Head spa', nails: 'Nails', makeup: 'Makeup', photo: 'Photo'
  };
  var CAT_FALLBACK_DUR = { color: 75, headspa: 60, nails: 60, oliveyoung: 40, makeup: 60, photo: 45 };

  var CAT_SEARCH = {
    color: 'personal color colour analysis palette draping 퍼스널컬러 个人色彩 色彩测试 色彩诊断 パーソナルカラー カラー診断',
    headspa: 'head spa scalp hair spa 두피 헤드스파 头疗 头皮护理 ヘッドスパ 頭皮 スカルプ',
    nails: 'gel nails manicure nail 네일 美甲 ネイル ジェル',
    oliveyoung: 'olive young skincare haul sunscreen 올리브영 オリーブヤング',
    makeup: 'makeup make-up make up glam 메이크업 化妆 彩妆 メイク メイクアップ',
    photo: 'photo studio portrait profile headshot 사진 촬영 写真 形象照 证件照 摄影 拍照 プロフィール写真 撮影'
  };
  var HOOD_SEARCH = {
    seongsu: 'seongsu 성수 圣水洞 聖水 ソンス ttukseom 뚝섬 서울숲 seoul forest',
    hongdae: 'hongdae yeonnam hongik 홍대 연남 弘大 ホンデ ヨンナム hapjeong 합정 sangsu 상수',
    myeongdong: 'myeongdong 명동 明洞 ミョンドン euljiro 을지로 종로 jongno 乙支路 钟路 ウルジロ ジョンノ',
    gangnam: 'gangnam sinsa apgujeong cheongdam dosan garosu 강남 신사 압구정 청담 도산 가로수길 江南 新沙 狎鸥亭 清潭 カンナム シンサ アプグジョン チョンダム hannam itaewon jamsil 한남 이태원 잠실 汉南 梨泰院 蚕室 ハンナム イテウォン チャムシル'
  };

  /* Focused areas inside the four KV neighbourhoods (matched on the station
     text of each shop) + areas still being curated, which fall back to the
     nearest neighbourhood's popular salons so a route is never empty. */
  var REGION_SUB = [
    { id: 'apgujeong', kind: 'sub', parent: 'gangnam', label: 'Apgujeong · Cheongdam', rx: /Apgujeong|Cheongdam|Gangnam-gu Office/i },
    { id: 'sinsa', kind: 'sub', parent: 'gangnam', label: 'Sinsa · Garosu-gil', rx: /Sinsa|Dosan/i },
    { id: 'yeonnam', kind: 'soon', parent: 'hongdae', label: 'Yeonnam', rx: /Yeonnam/i },
    { id: 'hannam', kind: 'soon', parent: 'gangnam', label: 'Hannam · Itaewon', rx: /Hannam|Itaewon/i },
    { id: 'jamsil', kind: 'soon', parent: 'gangnam', label: 'Jamsil', rx: /Jamsil/i },
    { id: 'euljiro', kind: 'soon', parent: 'myeongdong', label: 'Euljiro · Jongno', rx: /Euljiro|Jongno/i }
  ];

  /* 1.5px line icons (categories shared by builder, search, picker, PDP) */
  var CAT_ICON = {
    color: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3.5c3.2 4 5.5 6.6 5.5 9.9a5.5 5.5 0 0 1-11 0c0-3.3 2.3-5.9 5.5-9.9Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    headspa: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 9.5c2.7-2.2 5.3-2.2 8 0s5.3 2.2 8 0M4 14.5c2.7-2.2 5.3-2.2 8 0s5.3 2.2 8 0" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    nails: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="8" y="10.5" width="8" height="9.5" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10.5 10.5V6.5c0-.6.4-1 1-1h1c.6 0 1 .4 1 1v4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    oliveyoung: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5.5 8h13l-1 12h-11l-1-12Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M9 8V6.2a3 3 0 0 1 6 0V8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    makeup: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="8.5" y="11" width="7" height="9" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10 11V6.2l1.2-1.7h1.6L14 6.2V11" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    photo: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="3.5" y="7" width="17" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="13.5" r="3.4" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8.5 7l1.4-2.5h4.2L15.5 7" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>'
  };
  var ICON_CHECK = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12.6 9.2 16.8 19 7.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_CHECK_SM = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="M5 12.6 9.2 16.8 19 7.4" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_PLUS = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/></svg>';
  var ICON_INFO = '<svg class="note-ico" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 11v5M12 7.6v.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

  /* ── state ───────────────────────────────────────────────────────────── */
  var DEFAULTS = {
    view: 'home', hood: 'seongsu', mods: DEFAULT_MODS.slice(), picks: {}, planSaved: false,
    sxHood: 'all', sxCat: 'all', sxSort: 'recommended', sxOnline: false, sxEn: false
  };
  var state = {
    view: 'home', hood: 'seongsu', mods: DEFAULT_MODS.slice(), picks: {}, planSaved: false,
    sxHood: 'all', sxCat: 'all', sxSort: 'recommended', sxOnline: false, sxEn: false,
    booked: {}, trip: { name: '', date: '', party: 1 }
  };
  var sxQuery = '';

  function loadSaved() {
    var cur = null;
    try { cur = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { cur = null; }
    if (cur && typeof cur === 'object') return cur;
    var out = {};
    try {
      var old = JSON.parse(localStorage.getItem(OLD_KEYS[0]) || '{}') || {};
      if (old.hood) out.hood = old.hood;
      if (old.picks && typeof old.picks === 'object') out.picks = old.picks;
    } catch (e) {}
    return out;
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        hood: state.hood, mods: state.mods, picks: state.picks, planSaved: state.planSaved,
        booked: state.booked, trip: state.trip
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
  var REGION = {};
  var REGION_ORDER = [];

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
    SHOP = {}; HOOD = {}; CAT = {}; HOOD_ORDER = []; REGION = {}; REGION_ORDER = [];
    SHOPS.forEach(function (s) { SHOP[s.id] = s; });
    cat.neighborhoods.forEach(function (h) { HOOD[h.id] = h; HOOD_ORDER.push(h.id); });
    cat.categories.forEach(function (c) { CAT[c.id] = c; });
    REGION.all = { id: 'all', kind: 'all', label: 'All Seoul' };
    REGION_ORDER.push('all');
    HOOD_ORDER.forEach(function (id) {
      REGION[id] = { id: id, kind: 'hood', label: (HOOD[id] && (HOOD[id].short || HOOD[id].name)) || id };
      REGION_ORDER.push(id);
    });
    REGION_SUB.forEach(function (r) { REGION[r.id] = r; REGION_ORDER.push(r.id); });
  }
  function catDur(catId) {
    var c = CAT[catId];
    return c && c.duration ? c.duration : (CAT_FALLBACK_DUR[catId] || 60);
  }
  function catShort(catId) {
    return CAT[catId] && CAT[catId].short ? CAT[catId].short : (MOD_LABEL[catId] || catId);
  }
  function catName(catId) {
    return CAT[catId] && CAT[catId].name ? CAT[catId].name : (MOD_LABEL[catId] || catId);
  }
  function hoodShops(hoodId) { return SHOPS.filter(function (s) { return s.hood === hoodId; }); }
  function revVal(s) { return s.review_count == null ? -1 : s.review_count; }
  function ratVal(s) { return s.rating == null ? -1 : s.rating; }
  function sortByReviews(list) {
    return list.slice().sort(function (a, b) { return (revVal(b) - revVal(a)) || (ratVal(b) - ratVal(a)) || (a.order - b.order); });
  }
  function sortByRating(list) {
    return list.slice().sort(function (a, b) { return (ratVal(b) - ratVal(a)) || (revVal(b) - revVal(a)) || (a.order - b.order); });
  }
  function sortByName(list) {
    return list.slice().sort(function (a, b) { return a.name.localeCompare(b.name) || (a.order - b.order); });
  }
  function sortCatList(list, sort) {
    if (sort === 'rating') return sortByRating(list);
    if (sort === 'name') return sortByName(list);
    return sortByReviews(list);
  }
  function shopInRegion(shop, regionId) {
    var r = REGION[regionId];
    if (!r || !shop) return false;
    if (r.kind === 'all') return true;
    if (r.kind === 'hood') return shop.hood === r.id;
    return shop.hood === r.parent && r.rx.test(shop.station || '');
  }
  function regionDirectShops(regionId, catId) {
    var r = REGION[regionId];
    if (!r) return [];
    if (r.kind === 'all') return SHOPS.filter(function (s) { return !catId || s.cat === catId; });
    if (r.kind === 'hood') return SHOPS.filter(function (s) { return s.hood === r.id && (!catId || s.cat === catId); });
    return SHOPS.filter(function (s) { return s.hood === r.parent && (!catId || s.cat === catId) && r.rx.test(s.station || ''); });
  }
  /* Salons for one region + treatment. A focused / expanding area with no
     salon of its own for that treatment borrows the parent neighbourhood's
     list (fallback 'nearby') instead of leaving the slot empty. */
  function regionList(regionId, catId) {
    var r = REGION[regionId];
    if (!r) return { list: [], fallback: null };
    if (r.kind === 'all' || r.kind === 'hood') return { list: regionDirectShops(regionId, catId), fallback: null };
    var direct = regionDirectShops(regionId, catId);
    if (direct.length) return { list: direct, fallback: null };
    if (r.parent) return { list: SHOPS.filter(function (s) { return s.hood === r.parent && s.cat === catId; }), fallback: 'nearby' };
    return { list: [], fallback: null };
  }
  function regionContainsShop(regionId, shop) {
    if (!shop) return false;
    if (shopInRegion(shop, regionId)) return true;
    var r = REGION[regionId];
    return !!(r && (r.kind === 'sub' || r.kind === 'soon') && r.parent && shop.hood === r.parent && regionDirectShops(regionId, shop.cat).length === 0);
  }
  function regionName(id) {
    var r = REGION[id];
    if (!r) return id || '';
    if (id === 'all') return T('All Seoul');
    if (r.kind === 'hood') return hoodName(HOOD[id]) || r.label;
    if (LANG !== 'en' && I18N.REGION4 && I18N.REGION4[id]) return I18N.REGION4[id][langIdx()];
    return r.label;
  }
  function listForSlot(regionId, catId) { return regionList(regionId, catId).list; }
  function slotKey(regionId, catId) { return regionId + ':' + catId; }
  /* Default pick = the most-reviewed salon (ties → rating, then catalogue order) */
  function recPick(regionId, catId) {
    var list = sortByReviews(listForSlot(regionId, catId));
    return list.length ? list[0] : null;
  }
  function slotShopFor(regionId, catId) {
    var chosenId = state.picks && state.picks[slotKey(regionId, catId)];
    if (chosenId && SHOP[chosenId] && SHOP[chosenId].cat === catId && regionContainsShop(regionId, SHOP[chosenId])) return SHOP[chosenId];
    return recPick(regionId, catId);
  }
  function activeModIds() {
    return MOD_ORDER.filter(function (c) { return state.mods.indexOf(c) > -1 && CAT[c]; });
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
    return MOD_LABEL[catId] || catShort(catId);
  }
  function catNameL(catId) {
    if (LANG !== 'en' && I18N.CAT4 && I18N.CAT4[catId]) return I18N.CAT4[catId].name[langIdx()];
    return catName(catId);
  }
  function modLabel(catId) {
    if (LANG !== 'en' && I18N.CAT4 && I18N.CAT4[catId]) return I18N.CAT4[catId].short[langIdx()];
    return MOD_LABEL[catId] || catShort(catId);
  }
  function chipLabel(id) {
    if (LANG !== 'en' && I18N.CHIP4 && I18N.CHIP4[id]) return I18N.CHIP4[id][langIdx()];
    return CHIP_LABEL[id] || catShort(id);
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
  /* The chosen visit date, or a week from today until one is set (or it has passed). */
  function visitDate() {
    var today = isoDate(new Date());
    return state.trip.date >= today ? state.trip.date : isoDate(new Date(Date.now() + 7 * 864e5));
  }
  function tripReady() { return !!state.trip.name && state.trip.date === visitDate(); }
  function fmtDate(iso) {
    var p = iso.split('-');
    try { return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString(I18N.HTML_LANG[LANG] || 'en', { weekday: 'short', month: 'short', day: 'numeric' }); } catch (e) { return iso; }
  }
  function dmCopiedMsg() { return state.trip.name ? T('Korean message copied.') : T('Korean DM copied — swap [이름] for your name'); }
  function dmFor(shop, timeStr) {
    var tpl = D.dm && D.dm[shop.cat];
    if (!tpl) return '';
    var dateIso = visitDate();
    var time = timeStr || stopTimeFor(currentStops(), shop.cat);
    var koMap = { venue: shop.ko, venueEn: shop.name, name: state.trip.name || '[이름]', date: koDate(dateIso), time: koTime(time), party: String(state.trip.party) };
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

  /* ── route builder ───────────────────────────────────────────────────── */
  /* Walk 15 min between stops; a 60-minute break (lunch / café) slots in
     before the third stop. Three modules → 10:00, 11:30, 13:30. */
  function gapsFor(n) {
    var g = [];
    for (var i = 0; i < n - 1; i++) g.push(i === 1 ? GAP_BREAK : GAP_WALK);
    return g;
  }
  function currentStops() {
    var cats = activeModIds();
    var gaps = gapsFor(cats.length);
    var t = START_MIN, stops = [];
    for (var i = 0; i < cats.length; i++) {
      if (i > 0) t += gaps[i - 1];
      var catId = cats[i], d = catDur(catId);
      var shop = slotShopFor(state.hood, catId);
      if (!shop) continue;
      stops.push({ catId: catId, shop: shop, start: t, end: t + d, dur: d });
      t += d;
    }
    return stops;
  }
  function routeTotals(stops) {
    if (!stops.length) return { stops: 0, mins: 0, range: '' };
    var last = stops[stops.length - 1];
    return {
      stops: stops.length,
      mins: last.end - stops[0].start,
      range: fmtTime(stops[0].start) + ' – ' + fmtTime(last.end)
    };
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
      parts.push(n + '. ' + st.shop.name + ' · ' + fmtTime(st.start) + '\n' + dmFor(st.shop, fmtTime(st.start)));
    });
    return parts.join('\n\n');
  }
  function inPlan(shop) {
    if (!shop || !state.planSaved) return false;
    if (state.mods.indexOf(shop.cat) < 0) return false;
    var cur = slotShopFor(state.hood, shop.cat);
    return !!cur && cur.id === shop.id;
  }

  /* ── splash + language switch DOM ────────────────────────────────────── */
  var splashEl = $('#splash'), splashLine = $('#splash-line');
  var langSwitch = $('#lang-switch'), langBtn = $('#lang-btn'), langMenu = $('#lang-menu'), langCurrent = $('#lang-current');
  var splashState = { visible: false, timer: null, outTimer: null };

  /* ── DOM refs ────────────────────────────────────────────────────────── */
  var siteHead = $('#site-head');
  var brandBtn = $('#brand-btn');
  var views = {
    home: $('#view-home'), search: $('#view-search'),
    plan: $('#view-plan'), settings: $('#view-settings')
  };
  var tabbar = $('#tabbar');
  var tabButtons = $$('.tab');

  var homeHoods = $('#home-hoods'), homeMods = $('#home-mods');
  var hoodNote = $('#hood-note');
  var routeList = $('#route-list'), routeSummary = $('#route-summary'), routeEmpty = $('#route-empty');
  var savePlan = $('#save-plan'), savePlanLabel = $('#save-plan-label');

  var searchInput = $('#search-input'), searchClear = $('#search-clear');
  var searchSub = $('#search-sub'), searchHoods = $('#search-hoods'), searchCats = $('#search-cats');
  var searchCount = $('#search-count'), searchFilter = $('#search-filter'), searchFilterLabel = $('#search-filter-label');
  var searchList = $('#search-list'), searchEmpty = $('#search-empty'), searchReset = $('#search-reset');

  var planRange = $('#plan-range');
  var planList = $('#plan-list'), planEmpty = $('#plan-empty'), planCta = $('#plan-cta');
  var planGoHome = $('#plan-go-home');
  var copyAll = $('#copy-all'), copyAllLabel = $('#copy-all-label'), openTaxiBtn = $('#open-taxi');

  var crossing = $('#crossing'), tripRow = $('#trip-row');
  var tripBackdrop = $('#trip-backdrop'), tripName = $('#trip-name'), tripDate = $('#trip-date'), tripParty = $('#trip-party');
  var askBackdrop = $('#ask-backdrop'), cardKinds = $('#card-kinds');

  var setLangs = $('#set-langs');

  var pdpBackdrop = $('#pdp-backdrop'), pdpSheet = $('#pdp-sheet'), pdpBody = $('#pdp-body'), pdpClose = $('#pdp-close'), pdpBar = $('#pdp-bar');
  var taxiBackdrop = $('#taxi-backdrop'), taxiSheet = $('#taxi-sheet'), taxiStops = $('#taxi-stops'), taxiCard = $('#taxi-card');
  var taxiClose = $('#taxi-close');
  var optBackdrop = $('#opt-backdrop'), optSheet = $('#opt-sheet'), optClose = $('#opt-close');
  var optFlags = $('#opt-flags'), optSort = $('#opt-sort'), optApply = $('#opt-apply');
  var infoBackdrop = $('#info-backdrop'), infoSheet = $('#info-sheet'), infoBody = $('#info-body'), infoClose = $('#info-close');
  var catBackdrop = $('#cat-backdrop'), catSheet = $('#cat-sheet'), catList = $('#cat-list');
  var catSearchBox = $('#cat-search-box');
  var catTitle = $('#cat-title'), catSub = $('#cat-sub'), catNote = $('#cat-note');
  var catSorts = $('#cat-sorts'), catSearch = $('#cat-search'), catSearchClear = $('#cat-search-clear');
  var catClose = $('#cat-close'), catEmpty = $('#cat-empty');

  var lastFocus = null;

  /* ══ HOME — modular route builder ══════════════════════════════════════ */
  /* Neighbourhood tabs — single choice, so they read as navigation. */
  function renderHoods() {
    if (!homeHoods) return;
    homeHoods.innerHTML = REGION_ORDER.filter(function (id) { return !!REGION[id]; }).map(function (id) {
      var on = state.hood === id;
      var label = regionName(id);
      return '<button class="hood-chip' + (on ? ' is-active' : '') + '" type="button" role="radio" aria-checked="' + on + '" data-home-hood="' + esc(id) + '" aria-label="' + esc(T('{name}, {n} salons', { name: label, n: regionDirectShops(id).length })) + '">' + esc(label) + '</button>';
    }).join('');
    var active = $('.is-active', homeHoods);
    if (active) {
      var left = active.offsetLeft, right = left + active.offsetWidth;
      if (left < homeHoods.scrollLeft || right > homeHoods.scrollLeft + homeHoods.clientWidth) homeHoods.scrollLeft = left - 20;
    }
    renderHoodNote();
  }

  function renderHoodNote() {
    if (!hoodNote) return;
    var r = REGION[state.hood];
    if (!r || r.kind !== 'soon') { hoodNote.hidden = true; hoodNote.innerHTML = ''; return; }
    var n = regionDirectShops(r.id).length;
    var area = regionName(r.id), parent = regionName(r.parent);
    var msg = n === 0
      ? T('{area} is still being curated — nearby {parent} favourites fill your route for now.', { area: area, parent: parent })
      : T('{area} is still being curated — its {n} own salons plus nearby {parent} favourites fill your route.', { area: area, parent: parent, n: n });
    hoodNote.innerHTML = ICON_INFO + '<span>' + esc(msg) + '</span>';
    hoodNote.hidden = false;
  }

  /* Treatment chips — multiple choice, one tap on / off. */
  function renderMods() {
    if (!homeMods) return;
    homeMods.innerHTML = MOD_ORDER.filter(function (c) { return !!CAT[c]; }).map(function (catId) {
      var on = state.mods.indexOf(catId) > -1;
      return '<button class="mod-chip' + (on ? ' is-on' : '') + '" type="button" data-mod-toggle="' + esc(catId) + '" aria-pressed="' + on + '">' +
        (on ? ICON_CHECK_SM : ICON_PLUS) + '<span>' + esc(modLabel(catId)) + '</span></button>';
    }).join('');
  }

  function guideHtml(catId) {
    return '<span class="guide g-' + esc(catId) + '" aria-hidden="true"><img src="assets/cast/' + (GUIDE[catId] || 'haetae') + '.webp?v=1" alt=""></span>';
  }
  /* The friends out walking: haetae leads, the others join with their treatment. */
  var castTimer = null;
  function renderCast() {
    var on = activeModIds().map(function (c) { return GUIDE[c]; });
    $$('.puppet').forEach(function (p) {
      var who = p.getAttribute('data-cast');
      p.classList.toggle('is-out', who !== 'haetae' && on.indexOf(who) < 0);
    });
  }
  function walk() {
    var sky = $('.view-home .sky');
    sky.classList.add('is-walking');
    clearTimeout(castTimer);
    castTimer = setTimeout(function () { sky.classList.remove('is-walking'); }, 2400);
  }

  function stopMetaHtml(shop) {
    var bits = [];
    var r = rateHtml(shop, true);
    if (r) bits.push(r);
    if (shop.station) bits.push(esc(stationL(shop.station)));
    return bits.join('<span class="tag-dot">·</span>');
  }
  function openLabel(st) {
    return esc(T('{name}, {cat} at {time} — open details', { name: shopName(st.shop), cat: catShortL(st.shop.cat), time: fmtTime(st.start) }));
  }
  function changeBtnHtml(st) {
    return '<button class="text-act" type="button" data-change="' + esc(st.catId) + '" aria-label="' + esc(T('Change shop — {cat}', { cat: catShortL(st.catId) })) + '">' + esc(T('Change')) + '</button>';
  }

  /* Home: a compact agenda to scan. */
  function dayStepHtml(st) {
    return '<li class="day-step" data-step="' + esc(st.catId) + '">' +
      guideHtml(st.catId) +
      '<div class="day-body">' +
        '<p class="day-top"><span class="step-time">' + fmtTime(st.start) + '</span><span class="step-cat">' + esc(catShortL(st.catId)) + '</span></p>' +
        '<button class="step-shop" type="button" data-open="' + esc(st.shop.id) + '" aria-haspopup="dialog" aria-label="' + openLabel(st) + '">' +
          '<span class="step-name">' + esc(shopName(st.shop)) + '</span>' +
          '<span class="step-meta">' + stopMetaHtml(st.shop) + '</span>' +
        '</button>' +
      '</div>' +
      changeBtnHtml(st) +
    '</li>';
  }

  /* My Plan: a timeline to act on — each stop carries its own booking button. */
  function planStepHtml(st) {
    var shop = st.shop;
    var booked = !!state.booked[shop.id];
    return '<li class="step' + (booked ? ' is-booked' : '') + '" data-step="' + esc(st.catId) + '">' +
      '<div class="step-top"><span class="step-time">' + fmtTime(st.start) + '</span><span class="step-cat">' + esc(catShortL(st.catId)) + ' · ' + esc(T('{n} min', { n: st.dur })) + '</span></div>' +
      '<button class="step-shop" type="button" data-open="' + esc(shop.id) + '" aria-haspopup="dialog" aria-label="' + openLabel(st) + '">' +
        '<span class="step-name">' + esc(shopName(shop)) + '</span>' +
        '<span class="step-meta">' + stopMetaHtml(shop) + '</span>' +
      '</button>' +
      (booked
        ? '<button class="btn btn-tint btn-block" type="button" data-card="' + esc(shop.id) + '">' + esc(T('Show in Korean')) + '</button>'
        : bookBtnHtml(shop, 'btn btn-tint btn-block')) +
      '<div class="step-actions">' +
        '<button class="text-act is-check" type="button" role="checkbox" aria-checked="' + booked + '" data-booked="' + esc(shop.id) + '"><i>' + (booked ? ICON_CHECK_SM : '') + '</i>' + esc(booked ? T('Booked') : T('Mark as booked')) + '</button>' +
        (!booked && shop.ig && shop.bookingUrl ? '<button class="text-act" type="button" data-dm="' + esc(st.catId) + '">' + esc(T('Copy DM')) + '</button>' : '') +
        (booked ? '' : changeBtnHtml(st)) +
        '<button class="text-act is-quiet" type="button" data-remove="' + esc(st.catId) + '" aria-label="' + esc(T('Remove {name}', { name: shopName(shop) })) + '">' + esc(T('Remove')) + '</button>' +
      '</div>' +
    '</li>';
  }

  /* The one booking route that works for this salon: its booking page, else
     Instagram (message copied on the way out), else the map listing. */
  function bookSite(url) {
    if (/(^|\.)creatrip\.com$/.test(hostOf(url))) return 'Creatrip';
    if (/(^|\.)naver\.(com|me)$/.test(hostOf(url))) return 'Naver';
    if (/(^|\.)fresha\.com$/.test(hostOf(url))) return 'Fresha';
    return '';
  }
  function hostOf(url) { try { return new URL(url).hostname; } catch (e) { return ''; } }
  function igUrl(shop) { return 'https://ig.me/m/' + encodeURIComponent(shop.ig); }
  function bookBtnHtml(shop, cls) {
    var href, action, label;
    if (shop.bookingUrl) {
      var site = bookSite(shop.bookingUrl);
      href = shop.bookingUrl; action = 'book';
      label = site ? T('Book on {site}', { site: site }) : T('Book online');
    } else if (shop.ig) { href = igUrl(shop); action = 'ig-dm'; label = T('Copy DM & open Instagram'); }
    else { href = naverUrl(shop); action = 'map'; label = T('Open in Naver Map'); }
    return '<a class="' + cls + '" href="' + esc(href) + '" target="_blank" rel="noopener" data-action="' + action + '" data-shop="' + esc(shop.id) + '">' + esc(label) + '</a>';
  }

  function englishLine(stops) {
    var k = stops.filter(function (st) { return st.shop.en_ok; }).length;
    if (!k) return '';
    if (k === 1 && stops.length === 1) return ' · ' + T('Books in English');
    return ' · ' + (k === stops.length ? T('all {n} book in English', { n: k }) : T('{k} of {n} book in English', { k: k, n: stops.length }));
  }
  function renderRoute() {
    if (!routeList) return;
    var stops = currentStops();
    var tot = routeTotals(stops);
    if (routeSummary) routeSummary.textContent = stops.length
      ? tot.range + (LANG === 'ko' ? ' · ' + fmtDur(tot.mins) : englishLine(stops))
      : '';
    routeList.innerHTML = stops.map(dayStepHtml).join('');
    if (routeEmpty) routeEmpty.hidden = stops.length > 0;
  }

  function renderSaveCta() {
    if (!savePlanLabel) return;
    savePlanLabel.textContent = state.planSaved ? T('Go to booking') : T('Save and go to booking');
    if (savePlan) savePlan.disabled = !currentStops().length;
  }

  function renderHome() {
    if (!REGION[state.hood]) return;
    renderCast();
    renderHoods();
    renderMods();
    renderRoute();
    renderSaveCta();
  }

  function setHomeHood(id) {
    if (!REGION[id] || state.hood === id) return;
    state.hood = id;
    save();
    refreshAll();
    walk();
    track('hood_select', { hood: id });
  }

  function toggleMod(catId) {
    if (!CAT[catId] || MOD_ORDER.indexOf(catId) < 0) return;
    var i = state.mods.indexOf(catId);
    var on;
    if (i > -1) { state.mods.splice(i, 1); on = false; }
    else { state.mods.push(catId); on = true; }
    state.mods = MOD_ORDER.filter(function (c) { return state.mods.indexOf(c) > -1; });
    save();
    refreshAll();
    if (on) walk();
    track('module_toggle', { hood: state.hood, cat: catId, kind: on ? 'on' : 'off' });
  }

  function savePlanAndGo() {
    var stops = currentStops();
    if (!stops.length) { toast(T('Switch on at least one treatment first.')); return; }
    var was = !!state.planSaved;
    state.planSaved = true;
    save();
    track('plan_saved', {
      hood: state.hood, stops: stops.length,
      services: stops.map(function (s) { return s.catId; }),
      kind: was ? 'update' : 'save'
    });
    showView('plan');
  }

  /* ══ SEARCH — all 107 salons ═══════════════════════════════════════════ */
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
  function searchResults() {
    var q = (sxQuery || '').trim().toLowerCase();
    var tokens = q ? q.split(/\s+/) : [];
    var list = SHOPS.filter(function (s) {
      if (state.sxHood !== 'all' && !shopInRegion(s, state.sxHood)) return false;
      if (state.sxCat !== 'all' && s.cat !== state.sxCat) return false;
      if (state.sxOnline && !s.online_booking) return false;
      if (state.sxEn && !s.en_ok) return false;
      if (tokens.length) {
        var hay = searchHay(s);
        for (var i = 0; i < tokens.length; i++) if (hay.indexOf(tokens[i]) < 0) return false;
      }
      return true;
    });
    return sortShops(list, state.sxSort);
  }
  function renderSearchChips() {
    if (!searchHoods || !searchCats) return;
    var hoods = REGION_ORDER.filter(function (id) { return REGION[id] && REGION[id].kind !== 'soon'; }).map(function (id) { return { id: id, label: regionName(id) }; });
    searchHoods.innerHTML = hoods.map(function (c) {
      var on = state.sxHood === c.id;
      return '<button class="cat-chip' + (on ? ' is-active' : '') + '" type="button" data-sxhood="' + esc(c.id) + '" aria-pressed="' + on + '">' + esc(c.label) + '</button>';
    }).join('');
    var cats = [{ id: 'all', label: T('All') }].concat(MOD_ORDER.filter(function (c) { return !!CAT[c]; }).map(function (c) { return { id: c, label: chipLabel(c) }; }));
    searchCats.innerHTML = cats.map(function (c) {
      var on = state.sxCat === c.id;
      return '<button class="cat-chip' + (on ? ' is-active' : '') + '" type="button" data-sxcat="' + esc(c.id) + '" aria-pressed="' + on + '">' + esc(c.label) + '</button>';
    }).join('');
  }
  function sxRowHtml(s) {
    var hood = HOOD[s.hood] || { short: s.hood };
    var where = (state.sxHood === 'all' ? hoodName(hood) + ' · ' : '') + catShortL(s.cat);
    var facts = [rateHtml(s, true), esc(where), enTagHtml(s)].filter(Boolean).join('<span class="tag-dot">·</span>');
    var note = noteL(s.note);
    var added = inPlan(s);
    return '<li class="sx-row">' +
      '<button class="sx-row-main" type="button" data-open="' + esc(s.id) + '" aria-haspopup="dialog" aria-label="' + esc(T('{name}, {cat} in {hood} — open details', { name: shopName(s), cat: catShortL(s.cat), hood: hoodName(hood) })) + '">' +
        (s.photo ? '<span class="sx-thumb"><img src="' + esc(s.photo) + '" alt="" width="64" height="64" loading="lazy"></span>' : '') +
        '<span class="sx-body">' +
          '<span class="sx-name">' + esc(shopName(s)) + '</span>' +
          '<span class="sx-meta">' + facts + '</span>' +
          (note ? '<span class="sx-note">' + esc(note) + '</span>' : '') +
        '</span>' +
      '</button>' +
      '<button class="sx-add' + (added ? ' is-in' : '') + '" type="button" data-add="' + esc(s.id) + '" aria-pressed="' + (added ? 'true' : 'false') + '" aria-label="' + esc(added ? T('In My Plan — {name}', { name: shopName(s) }) : T('Add {name} to My Plan', { name: shopName(s) })) + '">' + (added ? ICON_CHECK : ICON_PLUS) + '</button>' +
    '</li>';
  }
  function renderSearch() {
    if (!searchList) return;
    renderSearchChips();
    var list = searchResults();
    if (searchSub) searchSub.textContent = T('{n} salons across Seoul', { n: SHOPS.length });
    if (searchCount) searchCount.textContent = T(list.length === 1 ? '{n} salon' : '{n} salons', { n: list.length });
    var fc = (state.sxOnline ? 1 : 0) + (state.sxEn ? 1 : 0) + (state.sxSort !== 'recommended' ? 1 : 0);
    if (searchFilter) searchFilter.classList.toggle('is-on', fc > 0);
    if (searchFilterLabel) searchFilterLabel.textContent = fc ? T('Filter · {n}', { n: fc }) : T('Filter');
    if (searchClear) searchClear.hidden = !sxQuery;
    if (!list.length) {
      searchList.innerHTML = '';
      if (searchEmpty) searchEmpty.hidden = false;
    } else {
      if (searchEmpty) searchEmpty.hidden = true;
      searchList.innerHTML = list.map(sxRowHtml).join('');
    }
  }
  function resetSearch() {
    sxQuery = '';
    if (searchInput) searchInput.value = '';
    if (searchClear) searchClear.hidden = true;
    state.sxHood = 'all'; state.sxCat = 'all'; state.sxOnline = false; state.sxEn = false; state.sxSort = 'recommended';
    renderSearch();
  }

  function addToPlan(shop, src) {
    if (!shop) return;
    var hadPlan = !!state.planSaved && currentStops().length > 0;
    var fits = regionContainsShop(state.hood, shop);
    var moved = !fits && hadPlan;
    var wasIn = inPlan(shop);
    if (!fits) state.hood = shop.hood;
    if (state.mods.indexOf(shop.cat) < 0) state.mods.push(shop.cat);
    state.mods = MOD_ORDER.filter(function (c) { return state.mods.indexOf(c) > -1; });
    state.picks[slotKey(state.hood, shop.cat)] = shop.id;
    state.planSaved = true;
    save();
    refreshAll();
    var stops = currentStops();
    var time = stopTimeFor(stops, shop.cat);
    var msg;
    if (wasIn) msg = T('Already in My Plan — {name} at {time}', { name: shopName(shop), time: time });
    else if (moved) msg = T('Added to My Plan — {name} at {time} · plan moved to {hood}', { name: shopName(shop), time: time, hood: regionName(state.hood) });
    else msg = T('Added to My Plan — {name} at {time}', { name: shopName(shop), time: time });
    toast(msg);
    track('plan_add', { hood: shop.hood, cat: shop.cat, name: shop.name, kind: src || 'search' });
    refreshPdpIfOpen();
  }

  function removeFromPlan(catId) {
    var shop = slotShopFor(state.hood, catId);
    var name = shop ? shopName(shop) : catShortL(catId);
    state.mods = state.mods.filter(function (c) { return c !== catId; });
    save();
    refreshAll();
    toast(T('Removed {name} from My Plan', { name: name }));
    track('plan_remove', { hood: state.hood, cat: catId, name: shop ? shop.name : catId, kind: 'plan' });
    refreshPdpIfOpen();
  }

  /* ══ MY PLAN ═══════════════════════════════════════════════════════════ */
  function renderPlan() {
    if (!planList) return;
    var stops = state.planSaved ? currentStops() : [];
    var tot = routeTotals(stops);
    var done = stops.filter(function (st) { return state.booked[st.shop.id]; }).length;
    planRange.hidden = crossing.hidden = tripRow.hidden = !stops.length;
    planRange.textContent = !stops.length ? '' : done === stops.length
      ? T('All booked. See you in Seoul!') : T('{k} of {n} booked', { k: done, n: stops.length });
    if (crossing.childElementCount !== stops.length + 1) {
      crossing.innerHTML = '<i><img src="assets/cast/haetae.webp?v=1" alt=""></i>' + stops.map(function () { return '<span></span>'; }).join('');
    }
    $$('span', crossing).forEach(function (s, i) { s.classList.toggle('is-done', i < done); });
    crossing.style.setProperty('--at', stops.length ? done / stops.length : 0);
    tripRow.innerHTML = tripReady()
      ? '<span>' + esc([fmtDate(visitDate()), state.trip.party === 1 ? T('1 person') : T('{n} people', { n: state.trip.party }), state.trip.name].join(' · ')) + '</span><b>' + esc(T('Edit')) + '</b>'
      : '<span>' + esc(regionName(state.hood) + ' · ' + tot.range) + '</span><b>' + esc(T('Add your name and date')) + '</b>';
    planList.innerHTML = stops.map(planStepHtml).join('');
    if (planEmpty) planEmpty.hidden = stops.length > 0;
    if (planCta) planCta.hidden = stops.length === 0;
    var dmStops = stops.filter(function (st) { return !!st.shop.ig; });
    copyAll.hidden = dmStops.length < 2;
    copyAllLabel.textContent = T('Copy {n} Instagram DMs', { n: dmStops.length });
  }
  function setBooked(shopId, on) {
    var shop = SHOP[shopId];
    if (!shop) return;
    if (on) state.booked[shopId] = 1; else delete state.booked[shopId];
    save();
    renderPlan();
    track('stop_booked', { name: shop.name, hood: shop.hood, cat: shop.cat, kind: on ? 'on' : 'off' });
  }

  /* Trip details sheet */
  function openTrip() {
    tripName.value = state.trip.name;
    tripDate.min = isoDate(new Date());
    tripDate.value = visitDate();
    tripParty.textContent = state.trip.party;
    lastFocus = document.activeElement;
    tripBackdrop.hidden = false;
    syncSheetScroll();
    try { $('#trip-sheet').focus({ preventScroll: true }); } catch (e) {}
  }
  function closeTrip() {
    if (tripBackdrop.hidden) return;
    tripBackdrop.hidden = true;
    syncSheetScroll();
    restoreFocus();
  }
  function saveTrip(e) {
    e.preventDefault();
    state.trip = { name: tripName.value.trim(), date: tripDate.value, party: +tripParty.textContent };
    save();
    refreshAll();
    closeTrip();
    track('trip_details', { kind: state.trip.name ? 'named' : 'no_name' });
  }

  /* Coming back from a booking page */
  var pendingBook = null;
  function askBooked() {
    var shop = pendingBook && SHOP[pendingBook];
    if (document.visibilityState !== 'visible' || !shop) return;
    if (state.booked[shop.id] || !inPlan(shop)) { pendingBook = null; return; }
    closePdp();
    $('#ask-shop').textContent = shopName(shop);
    askBackdrop.hidden = false;
    syncSheetScroll();
    try { $('#ask-sheet').focus({ preventScroll: true }); } catch (e) {}
  }
  function closeAsk(yes) {
    if (askBackdrop.hidden) return;
    var id = pendingBook;
    pendingBook = null;
    askBackdrop.hidden = true;
    syncSheetScroll();
    if (yes) { setBooked(id, true); showView('plan'); }
  }

  function copyAllDms() {
    var stops = currentStops().filter(function (st) { return !!st.shop.ig; });
    var text = allDmsText(stops);
    if (!text) return;
    copy(text, dmCopiedMsg());
    track('dm_copied', { hood: state.hood, kind: 'plan_all' });
  }
  function copyStopDm(catId) {
    var stops = currentStops();
    var st = null;
    for (var i = 0; i < stops.length; i++) if (stops[i].catId === catId) st = stops[i];
    if (!st) return;
    copy(dmFor(st.shop, fmtTime(st.start)), dmCopiedMsg());
    track('dm_copied', { name: st.shop.name, hood: st.shop.hood, cat: st.shop.cat, kind: 'plan_one' });
  }

  /* ══ CATEGORY SHOP SHEET — pick a salon for one treatment ══════════════
     Opens from a Home treatment card body. Search + sort (Most reviewed by
     default · Top rated · Name A–Z) + rows with station, ★ rating, review
     count, one-line note and a Selected badge. Tapping a row turns the
     module on (if it was off), writes the pick and closes the sheet. */
  var catSheetState = { open: false, catId: null, regionId: null, sort: 'reviews', query: '' };

  function catRowHtml(shop, current) {
    var active = !!current && current.id === shop.id;
    var meta = [];
    if (shop.rating != null) meta.push('<span class="rate"><span class="star" aria-hidden="true">★</span> ' + esc(shop.rating.toFixed(1)) + '</span>');
    if (shop.review_count != null) meta.push('<span class="cat-reviews">' + esc(T('{n} reviews', { n: fmtNum(shop.review_count) })) + '</span>');
    if (shop.station) meta.push('<span class="cat-station">' + esc(stationL(shop.station)) + '</span>');
    var note = noteL(shop.note);
    return '<button class="cat-row' + (active ? ' is-active' : '') + '" type="button" role="radio" aria-checked="' + (active ? 'true' : 'false') + '" data-catpick="' + esc(shop.id) + '">' +
      '<span class="cat-copy">' +
        '<span class="cat-name-line"><span class="cat-name">' + esc(shopName(shop)) + '</span>' + '</span>' +
        '<span class="cat-meta">' + meta.join('<span class="tag-dot">·</span>') + '</span>' +
        (note ? '<span class="cat-note-line">' + esc(note) + '</span>' : '') +
      '</span>' +
      '<span class="cat-check" aria-hidden="true">' + (active ? ICON_CHECK : '') + '</span>' +
    '</button>';
  }
  function catSheetResults() {
    var info = regionList(catSheetState.regionId, catSheetState.catId);
    var rows = info.list.slice();
    var q = (catSheetState.query || '').trim().toLowerCase();
    if (q) {
      var tokens = q.split(/\s+/);
      rows = rows.filter(function (s) {
        var hay = searchHay(s);
        for (var i = 0; i < tokens.length; i++) if (hay.indexOf(tokens[i]) < 0) return false;
        return true;
      });
    }
    return { rows: sortCatList(rows, catSheetState.sort), fallback: info.fallback };
  }
  function renderCatSheet() {
    if (!catList) return;
    var r = REGION[catSheetState.regionId];
    var catId = catSheetState.catId;
    if (!r || !CAT[catId]) return;
    var res = catSheetResults();
    var current = slotShopFor(catSheetState.regionId, catId);
    if (catTitle) catTitle.textContent = catShortL(catId);
    if (catSub) catSub.textContent = regionName(catSheetState.regionId) + ' · ' + T(res.rows.length === 1 ? '{n} salon' : '{n} salons', { n: res.rows.length });
    if (catSearchBox) catSearchBox.hidden = listForSlot(catSheetState.regionId, catId).length <= 8;
    if (catNote) {
      if (res.fallback === 'nearby' && r.parent) {
        catNote.textContent = T('No {cat} salons in {area} yet — showing popular {parent} salons nearby.', { cat: catShortL(catId), area: regionName(r.id), parent: regionName(r.parent) });
        catNote.hidden = false;
      } else { catNote.hidden = true; catNote.textContent = ''; }
    }
    $$('.sort-chip', catSorts).forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-catsort') === catSheetState.sort ? 'true' : 'false');
    });
    if (catSearchClear) catSearchClear.hidden = !catSheetState.query;
    if (!res.rows.length) {
      catList.innerHTML = '';
      if (catEmpty) catEmpty.hidden = false;
    } else {
      if (catEmpty) catEmpty.hidden = true;
      catList.innerHTML = res.rows.map(function (s) { return catRowHtml(s, current); }).join('');
    }
  }
  function openCatSheet(catId) {
    if (!CAT[catId] || !REGION[state.hood]) return;
    catSheetState.open = true;
    catSheetState.catId = catId;
    catSheetState.regionId = state.hood;
    catSheetState.sort = 'reviews';
    catSheetState.query = '';
    if (catSearch) catSearch.value = '';
    renderCatSheet();
    lastFocus = document.activeElement;
    catBackdrop.hidden = false;
    syncSheetScroll();
    if (catList) catList.scrollTop = 0;
    try { catSheet.focus({ preventScroll: true }); } catch (e) {}
    track('timeline_picker_open', { hood: state.hood, cat: catId, kind: 'cat_sheet' });
  }
  function closeCatSheet() {
    if (!catBackdrop || catBackdrop.hidden) return;
    catBackdrop.hidden = true;
    catSheetState.open = false;
    syncSheetScroll();
    restoreFocus();
  }
  function pickCatShop(shopId) {
    var shop = SHOP[shopId];
    if (!shop || !catSheetState.open) return;
    var catId = catSheetState.catId, regionId = catSheetState.regionId;
    var turnedOn = state.mods.indexOf(catId) < 0;
    if (turnedOn) {
      state.mods.push(catId);
      state.mods = MOD_ORDER.filter(function (c) { return state.mods.indexOf(c) > -1; });
    }
    state.picks[slotKey(regionId, catId)] = shop.id;
    save();
    refreshAll();
    closeCatSheet();
    var stops = currentStops();
    var time = stopTimeFor(stops, catId);
    toast(turnedOn
      ? T('{cat} on — {name} added at {time}', { cat: catShortL(catId), name: shopName(shop), time: time })
      : T('Route updated — {name} at {time}', { name: shopName(shop), time: time }));
    track('timeline_pick', { hood: regionId, cat: catId, name: shop.name, kind: 'cat_sheet' });
    if (turnedOn) track('module_toggle', { hood: regionId, cat: catId, kind: 'on' });
  }

  /* ══ PDP bottom sheet ══════════════════════════════════════════════════ */
  var pdpShopId = null;
  var pdpFrom = 'search';

  function bookingMethodL(shop) {
    if (shop.bookingUrl && shop.ig) return T('Online booking · Instagram DM');
    if (shop.bookingUrl) return T('Online booking');
    if (shop.ig) return T('Instagram DM');
    return T('Via Naver Map');
  }
  function pdpHtml(shop) {
    var hood = HOOD[shop.hood] || { short: shop.hood };
    var links = [];
    if (shop.ig) links.push('<a href="' + esc(igUrl(shop)) + '" target="_blank" rel="noopener" data-action="ig" data-shop="' + esc(shop.id) + '">' + esc(T('Instagram')) + '</a>');
    links.push('<a href="' + esc(naverUrl(shop)) + '" target="_blank" rel="noopener" data-action="map" data-shop="' + esc(shop.id) + '">' + esc(T('Map')) + '</a>');
    var tags = tagsHtml(shop, true);
    var altName = shopAltName(shop);
    function fact(k, v) { return '<div class="pdp-fact"><span class="pdp-fact-k">' + esc(T(k)) + '</span><span class="pdp-fact-v">' + esc(v) + '</span></div>'; }
    return '<div class="pdp-hero g-' + esc(shop.cat) + '">' + '<h2 class="pdp-name" id="pdp-name">' + esc(shopName(shop)) + '</h2>' +
      (altName ? '<p class="pdp-ko">' + esc(altName) + '</p>' : '') +
      '<img src="assets/cast/' + GUIDE[shop.cat] + '.webp?v=1" alt=""></div>' +
      '<p class="pdp-tags">' + (tags ? tags + '<span class="tag-dot">·</span>' : '') + '<span>' + esc(T('{cat} · {min} min', { cat: catShortL(shop.cat), min: catDur(shop.cat) })) + '</span></p>' +
      (inPlan(shop) ? '<p class="pdp-inplan">' + ICON_CHECK_SM + esc(T('In My Plan')) + '</p>' : '') +
      '<p class="pdp-note">' + esc(noteL(shop.note)) + '</p>' +
      '<div class="pdp-links">' + links.join('') + '</div>' +
      '<div class="pdp-facts">' +
        fact('Price', shop.bookingUrl ? T('Check on the booking page') : T('Quoted in DM')) +
        fact('Booking', bookingMethodL(shop)) +
        fact('Nearest station', shop.station ? stationL(shop.station) : hoodName(hood)) +
      '</div>' +
      '<div class="dm-head"><h3>' + esc(T('Message in Korean')) + '</h3><button class="text-act" type="button" data-action="dm" data-shop="' + esc(shop.id) + '" data-src="pdp">' + esc(T('Copy')) + '</button></div>' +
      '<p class="dm-text" lang="ko">' + esc(dmFor(shop, null)) + '</p>' +
      '<button class="text-act dm-trip" type="button" data-trip>' + esc(tripReady() ? T('Edit') : T('Add your name and date')) + '</button>' +
      '<p class="pdp-foot">' + esc(T('Planner only — nothing is booked or charged here.')) + '</p>';
  }
  function pdpBarHtml(shop) {
    var side = inPlan(shop)
      ? '<button class="btn btn-soft btn-lg" type="button" data-action="change-slot" data-shop="' + esc(shop.id) + '" data-cat="' + esc(shop.cat) + '">' + esc(T('Change')) + '</button>'
      : '<button class="btn btn-soft btn-lg" type="button" data-action="add-plan" data-shop="' + esc(shop.id) + '">' + esc(T('+ Add')) + '</button>';
    return side + bookBtnHtml(shop, 'btn btn-primary btn-lg');
  }
  function renderPdp(shop) {
    pdpBody.innerHTML = pdpHtml(shop);
    pdpBar.innerHTML = pdpBarHtml(shop);
  }
  function openPdp(id, from) {
    var shop = SHOP[id];
    if (!shop) return;
    pdpShopId = id;
    pdpFrom = from || state.view;
    renderPdp(shop);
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
  function refreshPdpIfOpen() {
    if (!pdpBackdrop || pdpBackdrop.hidden || !pdpShopId || !SHOP[pdpShopId]) return;
    renderPdp(SHOP[pdpShopId]);
  }

  /* ── Taxi sheet ──────────────────────────────────────────────────────── */
  var taxiKey = null;
  var cardKind = 'taxi';
  var CARDS = [
    { id: 'taxi', label: 'Taxi' },
    { id: 'arrive', label: 'Arriving', ko: '안녕하세요.\n{who}\n한국어가 서툴러서 천천히 말씀해 주시면 감사하겠습니다.', tr: 'Hello, I have a {time} booking. I don’t speak much Korean, so please speak slowly.' },
    { id: 'late', label: 'Running late', ko: '죄송합니다. 10분 정도 늦을 것 같아요. 괜찮을까요?', tr: 'Sorry, I’m running about 10 minutes late. Is that okay?' },
    { id: 'skin', label: 'Sensitive skin', ko: '피부가 예민해요. 자극이 적은 제품으로 부탁드려요.', tr: 'My skin is sensitive. Please use gentle products.' },
    { id: 'pay', label: 'Paying', ko: '해외 카드로 결제할 수 있나요?', tr: 'Can I pay with a foreign card?' }
  ];
  function phraseHtml(stops, shop) {
    var card = CARDS.filter(function (c) { return c.id === cardKind; })[0];
    var time = stopTimeFor(stops, shop.cat);
    var who = koTime(time).replace(' ', '\u00a0') + (state.trip.name ? '에 예약한 ' + state.trip.name + '입니다.' : '에 예약했습니다.');
    return '<p class="phrase-ko">' + esc(fill(card.ko, { who: who })) + '</p><p class="taxi-en">' + esc(T(card.tr, { time: time })) + '</p>';
  }
  function koNameSize(ko) {
    var n = String(ko || '').replace(/\s/g, '').length;
    return n <= 4 ? 'is-xl' : (n <= 6 ? 'is-lg' : 'is-md');
  }
  function renderTaxi() {
    if (!taxiCard) return;
    var curRegion = REGION[state.hood];
    var hood = HOOD[state.hood] || (curRegion && HOOD[curRegion.parent]) || HOOD.seongsu;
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
    cardKinds.innerHTML = CARDS.map(function (c) {
      return '<button class="card-tab' + (c.id === cardKind ? ' is-active' : '') + '" type="button" aria-pressed="' + (c.id === cardKind) + '" data-kind="' + c.id + '">' + esc(T(c.label)) + '</button>';
    }).join('');
    if (cardKind !== 'taxi') { taxiCard.innerHTML = phraseHtml(stops, shop); return; }
    taxiCard.innerHTML =
      '<p class="taxi-lead">' + esc((D.ko && D.ko.driver && D.ko.driver.lead) || '기사님, 여기로 가주세요.') + '</p>' +
      '<p class="taxi-name ' + koNameSize(shop.ko) + '">' + esc(shop.ko) + '</p>' +
      '<p class="taxi-station">' + esc(shopHood.stationKo + ' ' + ((D.ko && D.ko.driver && D.ko.driver.near) || '근처')) + '</p>' +
      '<p class="taxi-en">' + esc(T('Please take me here.')) + '<br>' + esc(shopName(shop)) + '</p>';
  }
  function openTaxi(shopId, kind) {
    taxiKey = shopId || null;
    cardKind = kind || 'taxi';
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

  /* ── Filter sheet (sort + booking flags) ─────────────────────────────── */
  function renderOptions() {
    if (!optFlags) return;
    $$('.opt-chip', optFlags).forEach(function (b) {
      var f = b.getAttribute('data-flag');
      var on = (f === 'online' && state.sxOnline) || (f === 'en' && state.sxEn);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $$('.opt-chip', optSort).forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-sort') === state.sxSort ? 'true' : 'false');
    });
    optApply.textContent = T('Show {n} salons', { n: searchResults().length });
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

  /* ── Info sheet (Service info · Data & sources) ──────────────────────── */
  var INFO = {
    about: {
      title: 'Service info',
      paras: [
        'Glow Day Seoul is a free planner for a K-beauty day in Seoul. Choose a neighbourhood, switch treatment modules on, swap any salon, and copy Korean booking messages written for each salon.',
        'Nothing is booked or paid here. Send each Korean DM to the salon on Instagram or its booking page — the salon confirms price and availability itself.',
        'The date in every DM is set to one week from today, and [이름] is where your name goes.'
      ]
    },
    data: {
      title: 'Data & sources',
      paras: [
        '107 salons across four main neighbourhoods — Seongsu, Hongdae, Myeongdong and Gangnam — plus focused areas inside them (Apgujeong · Cheongdam, Sinsa · Garosu-gil) matched by station (catalogue updated December 2026).',
        'Ratings appear only where a listing has them (sourced from Creatrip). No rating, review count or photo is made up.',
        'Links go to each salon’s own Instagram or booking page. Treatment durations are typical values by treatment type, and walking gaps are 15 minutes with a 60-minute break before the third stop.',
        'Your language, plan and choices stay in this browser; the only cookie remembers the intro splash for 24 hours.'
      ]
    }
  };
  function renderInfo(kind) {
    var inf = INFO[kind] || INFO.about;
    var html = '<h2 class="info-title" id="info-title">' + esc(T(inf.title)) + '</h2>' +
      inf.paras.map(function (p) { return '<p class="info-p">' + esc(T(p)) + '</p>'; }).join('');
    if (kind === 'data') {
      html += '<div class="info-list">' +
        HOOD_ORDER.map(function (id) {
          return '<div class="info-li"><span>' + esc(hoodName(HOOD[id])) + '</span><span>' + hoodShops(id).length + '</span></div>';
        }).join('') +
        REGION_SUB.filter(function (r) { return r.kind === 'sub' || regionDirectShops(r.id).length > 0; }).map(function (r) {
          return '<div class="info-li"><span>' + esc(regionName(r.id)) + '</span><span>' + regionDirectShops(r.id).length + '</span></div>';
        }).join('') +
        '<div class="info-li"><span>' + esc(T('Rated on listing')) + '</span><span>' + SHOPS.filter(function (s) { return s.rating != null; }).length + ' / ' + SHOPS.length + '</span></div>' +
        '</div>';
    }
    infoBody.innerHTML = html;
  }
  function openInfo(kind) {
    renderInfo(kind);
    lastFocus = document.activeElement;
    infoBackdrop.hidden = false;
    syncSheetScroll();
    try { infoSheet.focus({ preventScroll: true }); } catch (e) {}
    infoBody.scrollTop = 0;
    track('info_open', { kind: kind });
  }
  function closeInfo() {
    if (!infoBackdrop || infoBackdrop.hidden) return;
    infoBackdrop.hidden = true;
    syncSheetScroll();
    restoreFocus();
  }

  /* ── sheets: shared scroll lock / focus ──────────────────────────────── */
  function anySheetOpen() {
    return [pdpBackdrop, tripBackdrop, askBackdrop, taxiBackdrop, optBackdrop, infoBackdrop, catBackdrop].some(function (b) { return b && !b.hidden; });
  }
  function syncSheetScroll() {
    var anyOpen = anySheetOpen();
    document.body.style.overflow = anyOpen ? 'hidden' : '';
    document.body.classList.toggle('sheet-open', anyOpen);
  }
  /* Pull a sheet down by its grip or header to close it. */
  function bindSheetDrag() {
    $$('.sheet').forEach(function (sheet) {
      var startY = null, dy = 0, startT = 0;
      sheet.addEventListener('pointerdown', function (e) {
        if (!e.target.closest('.sheet-grip, .sheet-head') || e.target.closest('button')) return;
        startY = e.clientY; dy = 0; startT = e.timeStamp;
        sheet.setPointerCapture(e.pointerId);
        sheet.classList.add('is-dragging');
      });
      sheet.addEventListener('pointermove', function (e) {
        if (startY == null) return;
        dy = Math.max(0, e.clientY - startY);
        sheet.style.transform = 'translateY(' + dy + 'px)';
      });
      function end(e) {
        if (startY == null) return;
        var fast = dy > 40 && dy / Math.max(1, e.timeStamp - startT) > 0.6;
        startY = null;
        sheet.classList.remove('is-dragging');
        sheet.style.transform = '';
        if (e.type === 'pointerup' && (dy > 120 || fast)) $('.sheet-close, .sheet-close-btn', sheet).click();
      }
      sheet.addEventListener('pointerup', end);
      sheet.addEventListener('pointercancel', end);
    });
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
    tabButtons.forEach(function (b) {
      var on = b.getAttribute('data-tab') === v;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    if (v === 'home') { renderHome(); trackHomeView(); }
    else if (v === 'search') renderSearch();
    else if (v === 'plan') renderPlan();
    else if (v === 'settings') updateLangUi();
  }
  function showView(v, opts) {
    if (VIEWS.indexOf(v) < 0) v = 'home';
    var prev = state.view;
    state.view = v;
    syncUrl();
    applyView();
    if (!opts || !opts.noScroll) { try { window.scrollTo(0, 0); } catch (e) {} }
    if (prev !== v) {
      track('view_switch', { kind: v });
      if (v === 'search') track('explore_open', { hood: state.hood });
    }
  }
  function syncUrl() {
    try {
      var u = new URL(location.href);
      if (state.view === 'home') u.searchParams.delete('view'); else u.searchParams.set('view', state.view);
      u.searchParams.set('hood', state.hood);
      u.searchParams.delete('dur');
      u.searchParams.delete('course');
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    } catch (e) {}
  }
  function refreshAll() {
    renderHome();
    renderSearch();
    renderPlan();
    updateLangUi();
    refreshPdpIfOpen();
  }

  /* ── events ──────────────────────────────────────────────────────────── */
  function handleAction(t, e) {
    var action = t.getAttribute('data-action');
    var shopId = t.getAttribute('data-shop');
    var shop = shopId ? SHOP[shopId] : null;
    if (action === 'dm' && shop) {
      e.preventDefault();
      copy(dmFor(shop, null), dmCopiedMsg());
      track('dm_copied', { name: shop.name, hood: shop.hood, cat: shop.cat, kind: 'pdp' });
      return;
    }
    if (action === 'add-plan' && shop) {
      e.preventDefault();
      addToPlan(shop, 'pdp');
      return;
    }
    if (action === 'change-slot') {
      e.preventDefault();
      var catId = t.getAttribute('data-cat');
      closePdp();
      openCatSheet(catId);
      return;
    }
    if ((action === 'ig-dm' || action === 'book') && shop && inPlan(shop)) pendingBook = shop.id;
    if (action === 'ig-dm' && shop) {
      // the link itself opens Instagram; the message is on the clipboard by then
      copy(dmFor(shop, null), dmCopiedMsg());
      track('dm_copied', { name: shop.name, hood: shop.hood, cat: shop.cat, kind: 'open_ig' });
      track('shop_click', { name: shop.name, hood: shop.hood, cat: shop.cat, kind: 'ig' });
      return;
    }
    if (shop && (action === 'book' || action === 'ig' || action === 'map')) {
      track('shop_click', { name: shop.name, hood: shop.hood, cat: shop.cat, kind: action });
      return;
    }
  }

  function bindEvents() {
    bindSheetDrag();
    brandBtn.addEventListener('click', function () { showView('home'); });
    window.addEventListener('scroll', function () {
      if (siteHead) siteHead.classList.toggle('is-scrolled', (window.scrollY || 0) > 4);
    }, { passive: true });

    // bottom tabs — always visible
    tabButtons.forEach(function (b) {
      b.addEventListener('click', function () { showView(b.getAttribute('data-tab')); });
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

    // Home builder
    homeHoods.addEventListener('click', function (e) {
      var b = e.target.closest('[data-home-hood]');
      if (b) setHomeHood(b.getAttribute('data-home-hood'));
    });
    homeMods.addEventListener('click', function (e) {
      var tgl = e.target.closest('[data-mod-toggle]');
      if (tgl) toggleMod(tgl.getAttribute('data-mod-toggle'));
    });
    savePlan.addEventListener('click', savePlanAndGo);

    // Search
    var searchTimer = null, lastTracked = '';
    searchInput.addEventListener('input', function () {
      sxQuery = searchInput.value;
      if (searchClear) searchClear.hidden = !sxQuery;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {
        renderSearch();
        var q = sxQuery.trim().toLowerCase();
        if (q.length >= 2 && q !== lastTracked) { lastTracked = q; track('search_used', { kind: 'search' }); }
      }, 140);
    });
    searchInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); searchInput.blur(); } });
    searchClear.addEventListener('click', function () {
      sxQuery = ''; searchInput.value = ''; searchClear.hidden = true;
      renderSearch(); searchInput.focus();
    });
    searchHoods.addEventListener('click', function (e) {
      var c = e.target.closest('[data-sxhood]');
      if (!c) return;
      state.sxHood = c.getAttribute('data-sxhood');
      renderSearch();
      track('search_used', { kind: 'hood:' + state.sxHood });
    });
    searchCats.addEventListener('click', function (e) {
      var c = e.target.closest('[data-sxcat]');
      if (!c) return;
      state.sxCat = c.getAttribute('data-sxcat');
      renderSearch();
      track('search_used', { kind: 'cat:' + state.sxCat });
    });
    searchFilter.addEventListener('click', openOptions);
    searchReset.addEventListener('click', resetSearch);

    // Filter sheet
    optClose.addEventListener('click', closeOptions);
    optBackdrop.addEventListener('click', function (e) { if (e.target === optBackdrop) closeOptions(); });
    optFlags.addEventListener('click', function (e) {
      var c = e.target.closest('[data-flag]');
      if (!c) return;
      var f = c.getAttribute('data-flag');
      if (f === 'online') state.sxOnline = !state.sxOnline;
      if (f === 'en') state.sxEn = !state.sxEn;
      renderOptions(); renderSearch();
      track('more_options_open', { filter: f + ':' + (f === 'online' ? state.sxOnline : state.sxEn) });
    });
    optSort.addEventListener('click', function (e) {
      var c = e.target.closest('[data-sort]');
      if (!c) return;
      state.sxSort = c.getAttribute('data-sort');
      renderOptions(); renderSearch();
    });
    optApply.addEventListener('click', closeOptions);

    // My Plan
    planGoHome.addEventListener('click', function () { showView('home'); });
    copyAll.addEventListener('click', copyAllDms);
    openTaxiBtn.addEventListener('click', function () { openTaxi(); });
    tripRow.addEventListener('click', openTrip);
    $('#trip-close').addEventListener('click', closeTrip);
    tripBackdrop.addEventListener('click', function (e) { if (e.target === tripBackdrop) closeTrip(); });
    $('#trip-form').addEventListener('submit', saveTrip);
    $('#party-down').addEventListener('click', function () { tripParty.textContent = Math.max(1, +tripParty.textContent - 1); });
    $('#party-up').addEventListener('click', function () { tripParty.textContent = Math.min(6, +tripParty.textContent + 1); });
    $('#ask-yes').addEventListener('click', function () { closeAsk(true); });
    $('#ask-no').addEventListener('click', function () { closeAsk(false); });
    askBackdrop.addEventListener('click', function (e) { if (e.target === askBackdrop) closeAsk(false); });
    document.addEventListener('visibilitychange', askBooked);
    cardKinds.addEventListener('click', function (e) {
      var b = e.target.closest('[data-kind]');
      if (!b) return;
      cardKind = b.getAttribute('data-kind');
      renderTaxi();
      track('korean_card', { kind: cardKind });
    });

    // Settings
    setLangs.addEventListener('click', function (e) {
      var b = e.target.closest('[data-lang]');
      if (b) setLang(b.getAttribute('data-lang'));
    });

    // delegated taps
    document.addEventListener('click', function (e) {
      if (!e.target || !e.target.closest) return;
      if (!e.target.closest('#lang-switch')) closeLangMenu();
      var open = e.target.closest('[data-open]');
      if (open) { openPdp(open.getAttribute('data-open'), state.view); return; }
      var chg = e.target.closest('[data-change]');
      if (chg) { openCatSheet(chg.getAttribute('data-change')); return; }
      var dm = e.target.closest('[data-dm]');
      if (dm) { copyStopDm(dm.getAttribute('data-dm')); return; }
      var rem = e.target.closest('[data-remove]');
      if (rem) { removeFromPlan(rem.getAttribute('data-remove')); return; }
      var add = e.target.closest('[data-add]');
      if (add) { addToPlan(SHOP[add.getAttribute('data-add')], state.view === 'search' ? 'search' : state.view); return; }
      var bk = e.target.closest('[data-booked]');
      if (bk) { setBooked(bk.getAttribute('data-booked'), bk.getAttribute('aria-checked') !== 'true'); return; }
      var card = e.target.closest('[data-card]');
      if (card) { openTaxi(card.getAttribute('data-card'), 'arrive'); return; }
      if (e.target.closest('[data-trip]')) { openTrip(); return; }
      var info = e.target.closest('[data-info]');
      if (info) { openInfo(info.getAttribute('data-info')); return; }
      var t = e.target.closest('[data-action]');
      if (t) { handleAction(t, e); return; }
    });

    // category shop sheet
    catClose.addEventListener('click', closeCatSheet);
    catBackdrop.addEventListener('click', function (e) { if (e.target === catBackdrop) closeCatSheet(); });
    catSorts.addEventListener('click', function (e) {
      var chip = e.target.closest('[data-catsort]');
      if (!chip) return;
      catSheetState.sort = chip.getAttribute('data-catsort');
      renderCatSheet();
      track('search_used', { kind: 'catsort:' + catSheetState.sort });
    });
    catSearch.addEventListener('input', function () {
      catSheetState.query = catSearch.value;
      renderCatSheet();
    });
    catSearch.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); catSearch.blur(); } });
    catSearchClear.addEventListener('click', function () {
      catSheetState.query = '';
      catSearch.value = '';
      renderCatSheet();
      catSearch.focus();
    });
    catList.addEventListener('click', function (e) {
      var row = e.target.closest('[data-catpick]');
      if (row) pickCatShop(row.getAttribute('data-catpick'));
    });

    // PDP
    pdpClose.addEventListener('click', closePdp);
    pdpBackdrop.addEventListener('click', function (e) { if (e.target === pdpBackdrop) closePdp(); });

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

    // info sheet
    infoClose.addEventListener('click', closeInfo);
    infoBackdrop.addEventListener('click', function (e) { if (e.target === infoBackdrop) closeInfo(); });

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
        if (!tripBackdrop.hidden) { closeTrip(); return; }
        closeAsk(false); closeOptions(); closeTaxi(); closePdp(); closeInfo(); closeCatSheet();
      }
    });
  }

  /* ── language switch + splash ────────────────────────────────────────── */
  function normLang(value) {
    var v = String(value || '').toLowerCase();
    if (v === 'zh-cn' || v === 'zh-hans' || v === 'zh-tw' || v === 'zh-hant' || v === 'cn') return 'zh';
    if (v === 'ja-jp') return 'ja';
    if (v === 'ko-kr') return 'ko';
    return I18N.LANGS.indexOf(v) > -1 ? v : '';
  }
  function detectLang() {
    // 1) explicit ?lang= link
    var params = new URLSearchParams(location.search);
    var q = normLang(params.get('lang'));
    if (q) {
      try { localStorage.setItem(LANG_KEY, q); } catch (e) {}
      window.__GDS_LANG_SOURCE__ = 'url';
      return q;
    }
    // 2) the visitor's own pick in the language switcher (localStorage gds.lang)
    try {
      var s = normLang(localStorage.getItem(LANG_KEY));
      if (s) { window.__GDS_LANG_SOURCE__ = 'stored'; return s; }
    } catch (e) {}
    // 3) first visit: IP-country default stamped on <html> by functions/_middleware.js
    var init = normLang(window.__GDS_INITIAL_LANG__);
    if (init) { window.__GDS_LANG_SOURCE__ = window.__GDS_INITIAL_LANG_SOURCE__ || 'geo'; return init; }
    var g = normLang(document.documentElement.getAttribute('data-geo-lang'));
    if (g) { window.__GDS_LANG_SOURCE__ = 'geo'; return g; }
    // 4) everything else
    window.__GDS_LANG_SOURCE__ = 'default';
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
    $$('.set-lang').forEach(function (b) {
      b.setAttribute('aria-checked', b.getAttribute('data-lang') === LANG ? 'true' : 'false');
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
    window.__GDS_LANG_SOURCE__ = 'manual';
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
    applyStaticI18n();
    updateLangUi();
    syncLangUrl();
    if (!changed) return;
    if (splashLine) splashLine.textContent = T('Your Seoul glow day starts here.');
    refreshAll();
    track('lang_switch', { lang: lang });
  }

  function cookieSeen(key) {
    return ('; ' + document.cookie).indexOf('; ' + key + '=1') > -1;
  }
  function showSplashNow() {
    if (!splashEl) return;
    if (splashLine) splashLine.textContent = T('Your Seoul glow day starts here.');
    splashEl.hidden = false;
    splashEl.classList.remove('is-out');
    document.body.classList.add('splash-open');
    splashState.visible = true;
    clearTimeout(splashState.timer); clearTimeout(splashState.outTimer);
    splashState.timer = setTimeout(dismissSplash, 1200);
  }
  function showSplashIfNeeded() {
    if (!splashEl) return;
    var params = new URLSearchParams(location.search);
    var force = params.get('splash') === '1';
    if (!force && cookieSeen('gds_seen_splash')) return;
    showSplashNow();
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
    if (saved && typeof saved.hood === 'string' && REGION[saved.hood]) state.hood = saved.hood;
    if (saved && Array.isArray(saved.mods)) {
      state.mods = MOD_ORDER.filter(function (c) { return saved.mods.indexOf(c) > -1 && CAT[c]; });
    }
    if (saved && saved.picks && typeof saved.picks === 'object') state.picks = saved.picks;
    if (saved && typeof saved.planSaved === 'boolean') state.planSaved = saved.planSaved;
    if (!state.picks || typeof state.picks !== 'object') state.picks = {};
    if (saved && saved.booked && typeof saved.booked === 'object') state.booked = saved.booked;
    if (saved && saved.trip && typeof saved.trip === 'object') {
      state.trip = {
        name: String(saved.trip.name || '').slice(0, 30),
        date: /^\d{4}-\d{2}-\d{2}$/.test(saved.trip.date) ? saved.trip.date : '',
        party: Math.min(6, Math.max(1, parseInt(saved.trip.party, 10) || 1))
      };
    }
    state.view = 'home';
    state.sxHood = 'all'; state.sxCat = 'all'; state.sxSort = 'recommended'; state.sxOnline = false; state.sxEn = false;

    if (!REGION[state.hood]) state.hood = 'seongsu';
    if (!state.mods.length && !(saved && Array.isArray(saved.mods))) state.mods = DEFAULT_MODS.slice();

    var params = new URLSearchParams(location.search);
    var h = params.get('hood');
    if (h && REGION[h]) state.hood = h;
    var v = params.get('view');
    if (v === 'discover') v = 'home';
    if (v === 'explore') v = 'search';
    if (v === 'day') v = 'plan';
    if (v && VIEWS.indexOf(v) > -1) state.view = v;
  }

  function boot() {
    LANG = detectLang();
    window.__GDS_LANG__ = LANG;
    applyStaticI18n();
    updateLangUi();
    // translations are in place — lift the pre-paint mask (see index.html bootstrap)
    document.documentElement.classList.remove('gds-i18n-pending');
    bindEvents();
    showSplashIfNeeded();
    loadCatalog().then(function (cat) {
      setupIndex(cat);
      readInitialState();
      applyView();
      walk();
      window.__GDS_READY__ = true;
      window.__GDS_CATALOG_SOURCE__ = cat.source;
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
