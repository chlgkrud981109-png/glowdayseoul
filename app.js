/* ════════════════════════════════════════════════════════════════════════
   Glow Day Seoul — preview v4 (clean product tone)

   Flow: S1 Home (where are you staying?) → S2 Duration (how long?) →
         S3 My Day (3-stop timeline + Korean DMs) with branches:
         A PDP bottom sheet · A2 change-slot picker · B Explore 107 salons
         + Filter sheet · C Haetae tab · Taxi driver sheet.

   Catalog comes from GET /api/shops (KV-backed, built-in 40 fallback),
   with data.js as the last-resort fallback when the API cannot be reached.
   ════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var D = window.GDS || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var ORDER_ALL = ['color', 'headspa', 'nails', 'oliveyoung', 'makeup', 'photo'];
  var ORDER_SALON = ['color', 'headspa', 'nails', 'makeup', 'photo'];
  var START_MIN = 10 * 60;
  var KEY = 'gds.v4';
  var OLD_KEYS = ['gds.karrot.v3', 'gds.karrot.v1'];
  var VIEWS = ['home', 'duration', 'day', 'explore', 'haetae'];
  var TAB_VIEWS = ['day', 'explore', 'haetae'];

  var CAT_LABEL = {
    color: 'Personal colour', headspa: 'Head spa', nails: 'Gel nails',
    oliveyoung: 'Olive Young', makeup: 'Makeup', photo: 'Profile photo'
  };
  var CAT_FALLBACK_DUR = { color: 75, headspa: 60, nails: 60, oliveyoung: 40, makeup: 60, photo: 45 };

  /* Day templates: categories in order + minutes before each next stop.
     gap = walk time (+ a café/lunch pause where the day has room for one). */
  var DAY_PLANS = {
    '2-3h': { label: '2–3 hours', cats: ['nails', 'headspa', 'photo'], gaps: [5, 5] },
    'half': { label: 'Half day', cats: ['color', 'headspa', 'nails'], gaps: [15, 60] },
    'full': { label: 'Full day', cats: ['color', 'headspa', 'nails', 'makeup', 'photo'], gaps: [15, 60, 15, 15] }
  };
  var DUR_META = {
    '2-3h': { name: '2–3 hours', sub: 'Three quick stops, done before lunch' },
    'half': { name: 'Half day', sub: 'The classic glow day — colour, head spa, nails' },
    'full': { name: 'Full day', sub: 'Everything — colour, head spa, nails, makeup, photo' }
  };

  var CAT_SEARCH = {
    color: 'personal color colour analysis palette draping 퍼스널컬러',
    headspa: 'head spa scalp hair spa 두피 헤드스파',
    nails: 'gel nails manicure nail 네일',
    oliveyoung: 'olive young skincare haul sunscreen 올리브영',
    makeup: 'makeup make-up make up glam 메이크업',
    photo: 'photo studio portrait profile headshot 사진 촬영'
  };
  var HOOD_SEARCH = {
    seongsu: 'seongsu 성수',
    hongdae: 'hongdae yeonnam hongik 홍대 연남',
    myeongdong: 'myeongdong 명동',
    gangnam: 'gangnam sinsa apgujeong cheongdam 강남 신사 압구정 청담'
  };

  /* 1.5px line icons for categories (shared by Explore, picker and Haetae) */
  var CAT_ICON = {
    color: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3.5c3.2 4 5.5 6.6 5.5 9.9a5.5 5.5 0 0 1-11 0c0-3.3 2.3-5.9 5.5-9.9Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    headspa: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 9.5c2.7-2.2 5.3-2.2 8 0s5.3 2.2 8 0M4 14.5c2.7-2.2 5.3-2.2 8 0s5.3 2.2 8 0" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    nails: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="8" y="10.5" width="8" height="9.5" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10.5 10.5V6.5c0-.6.4-1 1-1h1c.6 0 1 .4 1 1v4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    oliveyoung: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5.5 8h13l-1 12h-11l-1-12Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M9 8V6.2a3 3 0 0 1 6 0V8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    makeup: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="8.5" y="11" width="7" height="9" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10 11V6.2l1.2-1.7h1.6L14 6.2V11" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    photo: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="3.5" y="7" width="17" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="13.5" r="3.4" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8.5 7l1.4-2.5h4.2L15.5 7" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>'
  };
  var ICON_CHECK = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12.6 9.2 16.8 19 7.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /* ── state ───────────────────────────────────────────────────────────── */
  var DEFAULTS = {
    view: 'home', hood: 'seongsu', dur: 'half', picks: {}, dayBuilt: false,
    exScope: 'hood', exCat: 'all', exSort: 'recommended', exOnline: false, exEn: false
  };
  var state = Object.assign({}, DEFAULTS);
  var exQuery = '';

  function loadSaved() {
    var cur = {};
    try { cur = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { cur = {}; }
    if (!cur || !Object.keys(cur).length) {
      try {
        var old = JSON.parse(localStorage.getItem(OLD_KEYS[0]) || '{}') || {};
        if (old.hood && old.hood !== 'all') cur.hood = old.hood;
        if (old.lastHood) cur.hood = old.lastHood;
        if (old.picks) cur.picks = old.picks;
      } catch (e) {}
    }
    return cur;
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        hood: state.hood, dur: state.dur, picks: state.picks, dayBuilt: state.dayBuilt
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
    var ms = (window.performance && performance.now) ? performance.now() : (Date.now() - 0);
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
    if (withCount && shop.review_count != null) s += ' <span class="rate-count">(' + esc(shop.review_count) + ')</span>';
    return s + '</span>';
  }
  function enTagHtml(shop) {
    return shop.en_ok ? '<span class="en-tag">EN</span>' : '';
  }
  function tagsHtml(shop, withCount) {
    var parts = [];
    var r = rateHtml(shop, withCount);
    if (r) parts.push(r);
    var e = enTagHtml(shop);
    if (e) parts.push(e);
    return parts.join('<span class="tag-dot">·</span>');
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
  function fmtDur(mins) {
    var h = Math.floor(mins / 60), m = mins % 60;
    return h + ' h' + (m ? ' ' + m + ' min' : '');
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
    function done() { toast(okMsg || 'Copied.'); }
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
      try { document.execCommand('copy'); done(); } catch (e) { toast('Select the text and copy it manually.'); }
      document.body.removeChild(ta);
    }
  }

  /* ── day builder ─────────────────────────────────────────────────────── */
  function buildStops(hoodId, catIds, gaps) {
    var t = START_MIN, stops = [];
    for (var i = 0; i < catIds.length; i++) {
      var catId = catIds[i];
      if (i > 0) t += gaps[i - 1] != null ? gaps[i - 1] : 15;
      var d = catDur(catId);
      var shop = catId === 'oliveyoung' ? null : slotShop(hoodId, catId);
      if (catId !== 'oliveyoung' && !shop) continue;
      stops.push({ catId: catId, shop: shop, start: t, end: t + d, dur: d });
      t += d;
    }
    return stops;
  }
  function buildDay(hoodId, dur) {
    var plan = DAY_PLANS[dur] || DAY_PLANS.half;
    return buildStops(hoodId, plan.cats, plan.gaps);
  }
  function dayRange(stops) {
    if (!stops.length) return '';
    return fmtTime(stops[0].start) + ' – ' + fmtTime(stops[stops.length - 1].end);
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

  /* ── DOM refs ────────────────────────────────────────────────────────── */
  var siteHead = $('#site-head');
  var brandBtn = $('#brand-btn');
  var views = {
    home: $('#view-home'), duration: $('#view-duration'), day: $('#view-day'),
    explore: $('#view-explore'), haetae: $('#view-haetae')
  };
  var tabbar = $('#tabbar');
  var tabButtons = $$('.tab');
  var hoodGrid = $('#hood-grid');
  var ctaPlan = null;
  var durHood = $('#dur-hood'), durList = $('#dur-list'), durBack = $('#dur-back');
  var dayTitle = $('#day-title'), dayRangeEl = $('#day-range');
  var tlList = $('#tl-list'), copyAll = $('#copy-all'), copyAllLabel = $('#copy-all-label');
  var openTaxiBtn = $('#open-taxi'), seeAllBtn = $('#see-all'), seeAllLabel = $('#see-all-label'), moreOptsBtn = null;
  var exBack = null, exTitle = $('#ex-title'), exSub = $('#ex-sub');
  var exSearch = $('#ex-search'), exClear = $('#ex-clear'), exScope = $('#ex-scope');
  var exScopeHood = $('#ex-scope-hood'), exScopeAll = $('#ex-scope-all');
  var exFilter = $('#ex-filter'), exFilterLabel = $('#ex-filter-label');
  var exCount = $('#ex-count'), exList = $('#ex-list'), exEmpty = $('#ex-empty'), exReset = $('#ex-reset');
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

  /* ── S1 · HOME ───────────────────────────────────────────────────────── */
  function renderHome() {
    if (!hoodGrid || !CATALOG) return;
    hoodGrid.innerHTML = (CATALOG.neighborhoods || []).map(function (h) {
      var n = hoodShops(h.id).length;
      return '<button class="hood-card" type="button" role="radio" aria-checked="' + (state.hood === h.id ? 'true' : 'false') + '" data-hood="' + esc(h.id) + '" aria-label="' + esc(h.short + ', ' + n + ' salons') + '">' +
        '<span class="hood-photo">' +
          '<img src="assets/v4-hood-' + esc(h.id) + '.webp" width="560" height="700" alt="' + esc(h.short + ', Seoul') + '" loading="lazy" decoding="async">' +
        '</span>' +
        '<span class="hood-copy">' +
          '<span class="hood-name">' + esc(h.short) + '</span>' +
          '<span class="hood-count">' + n + (n === 1 ? ' salon' : ' salons') + '</span>' +
        '</span>' +
      '</button>';
    }).join('');
  }
  function startFromHome(hoodId, kind) {
    if (!HOOD[hoodId]) hoodId = 'seongsu';
    state.hood = hoodId;
    save();
    track('hood_select', { hood: hoodId });
    track('first_cta_click', { hood: hoodId, kind: kind, ttf_ms: elapsedMs() });
    showView('duration');
  }

  /* ── S2 · DURATION ───────────────────────────────────────────────────── */
  function renderDuration() {
    if (!durList) return;
    var hood = HOOD[state.hood] || HOOD.seongsu;
    if (hood && durHood) durHood.textContent = hood.short;
    $$('.dur-card', durList).forEach(function (c) {
      var dur = c.getAttribute('data-dur');
      var on = dur === state.dur;
      var tot = planTotals(dur);
      var sub = c.querySelector('.dur-sub');
      if (sub) sub.textContent = tot.stops + (tot.stops === 1 ? ' stop' : ' stops') + ' · ' + fmtDur(tot.mins);
      c.classList.toggle('is-selected', on);
      c.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }
  function chooseDuration(dur) {
    if (!DAY_PLANS[dur]) dur = 'half';
    state.dur = dur;
    state.dayBuilt = true;
    save();
    var hoodId = state.hood;
    var stops = buildDay(hoodId, dur);
    track('plan_built', {
      hood: hoodId, duration: dur, stops: stops.length,
      services: stops.map(function (s) { return s.catId; }).filter(function (c) { return c !== 'oliveyoung'; })
    });
    showView('day');
  }

  /* ── S3 · MY DAY ─────────────────────────────────────────────────────── */
  function stopCardHtml(st) {
    if (st.catId === 'oliveyoung' || !st.shop) {
      var hood = HOOD[state.hood] || { short: 'Seoul', ko: '서울' };
      return '<li class="tl-item"><button class="stop-card" type="button" data-open-oy="1" aria-haspopup="dialog" aria-label="Olive Young — open details">' +
        '<span class="stop-time">' + fmtTime(st.start) + '</span>' +
        '<span class="stop-body">' +
          '<span class="stop-name">Olive Young</span>' +
          '<span class="stop-meta">Skincare run · ' + esc(hood.short) + '</span>' +
        '</span>' +
        '<span class="stop-side"></span>' +
      '</button></li>';
    }
    var shop = st.shop;
    var side = rateHtml(shop, false) + enTagHtml(shop);
    return '<li class="tl-item"><button class="stop-card" type="button" data-open="' + esc(shop.id) + '" aria-haspopup="dialog" aria-label="' + esc(shop.name + ', ' + catShort(shop.cat) + ' at ' + fmtTime(st.start) + ' — open details') + '">' +
      '<span class="stop-time">' + fmtTime(st.start) + '</span>' +
      '<span class="stop-body">' +
        '<span class="stop-name">' + esc(shop.name) + '</span>' +
        '<span class="stop-meta">' + esc(catShort(shop.cat)) + (shop.station ? ' · ' + esc(shop.station) : '') + '</span>' +
      '</span>' +
      '<span class="stop-side">' + side + '</span>' +
    '</button></li>';
  }
  function renderDay() {
    if (!tlList) return;
    var hood = HOOD[state.hood] || HOOD.seongsu;
    if (!hood) return;
    state.hood = hood.id;
    var stops = buildDay(hood.id, state.dur);
    var shopStops = stops.filter(function (s) { return !!s.shop; });
    dayTitle.textContent = hood.short + ' · ' + stops.length + (stops.length === 1 ? ' stop' : ' stops');
    dayRangeEl.textContent = dayRange(stops);
    tlList.innerHTML = stops.map(stopCardHtml).join('');
    copyAllLabel.textContent = 'Copy all ' + shopStops.length + ' Korean DMs';
    seeAllLabel.textContent = 'Browse all ' + hoodShops(hood.id).length + ' in ' + hood.short;
    copyAll.setAttribute('data-count', String(shopStops.length));
  }
  function copyAllDms() {
    var stops = buildDay(state.hood, state.dur);
    var text = allDmsText(stops);
    if (!text) return;
    var n = stops.filter(function (s) { return !!s.shop; }).length;
    copy(text, 'All ' + n + ' Korean DMs copied — swap [이름] for your name');
    track('dm_copied', { hood: state.hood, kind: 'day' });
  }

  /* ── Explore (Branch B) ──────────────────────────────────────────────── */
  function popScore(s) {
    if (s.rating != null && s.review_count != null) return 100000 + s.rating * Math.log(1 + s.review_count) * 1000;
    if (s.popular) return 1000 - (s.pop_rank || 99);
    return 0;
  }
  function recScore(s) { return (s.popular ? 3 : 0) + (s.en_ok ? 2 : 0) + (s.online_booking ? 1 : 0) + (s.ig ? 1 : 0); }
  function searchHay(s) {
    return [s.name, s.ko, s.station, s.note, s.ig || '', CAT_SEARCH[s.cat] || '', HOOD_SEARCH[s.hood] || '',
      s.en_ok ? 'en ok english' : '', s.online_booking ? 'online booking book' : '', s.dm_only ? 'ig dm only dm' : ''].join(' ').toLowerCase();
  }
  function sortShops(list, sort) {
    var arr = list.slice();
    if (sort === 'az') arr.sort(function (a, b) { return a.name.localeCompare(b.name); });
    else if (sort === 'popular') arr.sort(function (a, b) { return (popScore(b) - popScore(a)) || (recScore(b) - recScore(a)) || (a.order - b.order); });
    else arr.sort(function (a, b) { return (recScore(b) - recScore(a)) || (popScore(b) - popScore(a)) || (a.order - b.order); });
    return arr;
  }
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
    var meta = (state.exScope === 'all' ? hood.short + ' · ' : '') + catShort(shop.cat) + (shop.station ? ' · ' + shop.station : '');
    var tags = tagsHtml(shop, true);
    var ico = shop.photo
      ? '<span class="ex-ico"><img class="ex-photo" src="' + esc(shop.photo) + '" alt="" width="40" height="40" loading="lazy"></span>'
      : '<span class="ex-ico" aria-hidden="true">' + catIconHtml(shop.cat) + '</span>';
    return '<li class="ex-row"><button class="ex-row-btn" type="button" data-open="' + esc(shop.id) + '" aria-haspopup="dialog" aria-label="' + esc(shop.name + ', ' + catShort(shop.cat) + ' in ' + hood.short + ' — open details') + '">' +
      ico +
      '<span class="ex-body">' +
        '<span class="ex-name">' + esc(shop.name) + '</span>' +
        '<span class="ex-meta">' + esc(meta) + '</span>' +
        (tags ? '<span class="ex-tags">' + tags + '</span>' : '') +
      '</span>' +
    '</button></li>';
  }
  function filterCount() {
    return exploreResults().length;
  }
  function renderExplore() {
    if (!exList) return;
    var hood = HOOD[state.hood] || HOOD.seongsu;
    state.hood = hood.id;
    exTitle.textContent = state.exScope === 'all' ? 'All Seoul salons' : hood.short + ' salons';
    exSub.textContent = state.exScope === 'all'
      ? SHOPS.length + ' salons across four neighbourhoods'
      : hoodShops(hood.id).length + ' in ' + hood.short + ' · ' + SHOPS.length + ' across Seoul';
    exScopeHood.textContent = hood.short;
    exScopeAll.textContent = 'All Seoul';
    $$('.ex-tab', exScope).forEach(function (b) {
      var on = b.getAttribute('data-scope') === state.exScope;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    var list = exploreResults();
    exCount.textContent = list.length + (list.length === 1 ? ' salon' : ' salons');
    var filterCountNow = (state.exCat !== 'all' ? 1 : 0) + (state.exOnline ? 1 : 0) + (state.exEn ? 1 : 0);
    var filtersOn = filterCountNow > 0 || state.exSort !== 'recommended';
    exFilter.classList.toggle('is-on', filtersOn);
    exFilterLabel.textContent = filterCountNow ? 'Filter · ' + filterCountNow : 'Filter';
    if (!list.length) {
      exList.innerHTML = '';
      exEmpty.hidden = false;
    } else {
      exEmpty.hidden = true;
      exList.innerHTML = list.map(exRowHtml).join('');
    }
  }

  /* ── More options sheet ──────────────────────────────────────────────── */
  function renderOptions() {
    if (!optCats) return;
    var cats = [{ id: 'all', label: 'All' }].concat(ORDER_SALON.map(function (c) { return { id: c, label: catShort(c) }; }));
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
    optApply.textContent = 'Show ' + filterCount() + ' salons';
  }

  /* ── PDP bottom sheet (Branch A) ─────────────────────────────────────── */
  var pdpShopId = null;
  var pdpFrom = 'day';

  function pdpHtml(shop) {
    var hood = HOOD[shop.hood] || { short: shop.hood, stationKo: '', station: shop.station };
    var dm = dmFor(shop, null, 1);
    var links = [];
    if (shop.bookingUrl) links.push('<a href="' + esc(shop.bookingUrl) + '" target="_blank" rel="noopener" data-action="book" data-shop="' + esc(shop.id) + '">Book</a>');
    if (shop.ig) links.push('<a href="https://ig.me/m/' + encodeURIComponent(shop.ig) + '" target="_blank" rel="noopener" data-action="ig" data-shop="' + esc(shop.id) + '">Instagram</a>');
    links.push('<a href="' + esc(naverUrl(shop)) + '" target="_blank" rel="noopener" data-action="map" data-shop="' + esc(shop.id) + '">Map</a>');
    var r = rateHtml(shop, false);
    var isIn = inSlot(shop);
    var changeLabel = isIn ? 'Change this slot' : (pdpFrom === 'explore' ? 'Put this in My Day' : 'Change this slot');
    var pdpTags = tagsHtml(shop, true);
    return '<p class="pdp-kicker">' + esc(catName(shop.cat)) + ' · ' + catDur(shop.cat) + ' min</p>' +
      '<h2 class="pdp-name" id="pdp-name">' + esc(shop.name) + '</h2>' +
      '<p class="pdp-ko">' + esc(shop.ko) + '</p>' +
      '<p class="pdp-meta">' + esc(hood.short) + (shop.station ? ' · ' + esc(shop.station) : '') + '</p>' +
      (pdpTags ? '<p class="pdp-tags">' + pdpTags + '</p>' : '') +
      '<div class="pdp-facts"><span class="pdp-fact-k">Price</span><span class="pdp-fact-v">Quoted in DM</span></div>' +
      '<p class="pdp-note">' + esc(shop.note) + '</p>' +
      '<div class="dm-box">' +
        '<p class="dm-head">Korean DM</p>' +
        '<p class="dm-text">' + esc(dm) + '</p>' +
        '<p class="dm-note">Replace [이름] with your name. The date is set for next week.</p>' +
      '</div>' +
      '<button class="btn btn-primary btn-lg btn-block pdp-cta" type="button" data-action="dm" data-shop="' + esc(shop.id) + '" data-src="pdp">Copy Korean DM</button>' +
      '<div class="pdp-links">' + links.join('<span class="sep" aria-hidden="true">·</span>') + '</div>' +
      '<button class="pdp-change" type="button" data-action="change-slot" data-shop="' + esc(shop.id) + '" data-cat="' + esc(shop.cat) + '" data-hood="' + esc(shop.hood) + '">' + changeLabel + ' →</button>' +
      '<p class="pdp-foot">Planner only — the salon quotes its own price in the DM.</p>';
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
    pdpBody.innerHTML = '<p class="pdp-kicker">Olive Young · ' + catDur('oliveyoung') + ' min</p>' +
      '<h2 class="pdp-name" id="pdp-name">Olive Young</h2>' +
      '<p class="pdp-ko">올리브영</p>' +
      '<p class="pdp-meta">' + esc(hood.short) + ' · Nearest store</p>' +
      '<div class="pdp-facts"><span class="pdp-fact-k">Booking</span><span class="pdp-fact-v">No booking needed</span></div>' +
      '<p class="pdp-note">' + esc(tip) + '</p>' +
      '<a class="btn btn-primary btn-lg btn-block pdp-cta" href="https://map.naver.com/p/search/' + encodeURIComponent('올리브영 ' + hood.ko) + '" target="_blank" rel="noopener" data-action="oymap" data-hood="' + esc(hoodId) + '">Open in Map</a>' +
      '<p class="pdp-foot">Skincare run — nothing you buy here needs washing off.</p>';
    lastFocus = document.activeElement;
    pdpBackdrop.hidden = false;
    syncSheetScroll();
    try { pdpSheet.focus({ preventScroll: true }); } catch (e) {}
    pdpBody.scrollTop = 0;
    track('shop_view', { name: 'Olive Young', hood: hoodId, cat: 'oliveyoung' });
  }

  /* ── Change-slot picker (A2) ─────────────────────────────────────────── */
  var picker = { hoodId: null, catId: null };

  function pickRowHtml(shop, current) {
    var hood = HOOD[shop.hood] || { short: shop.hood, stationKo: '' };
    var active = !!current && current.id === shop.id;
    var tags = tagsHtml(shop, true);
    return '<button class="pick-row' + (active ? ' is-active' : '') + '" type="button" role="radio" aria-checked="' + active + '" data-pick="' + esc(shop.id) + '">' +
      '<span class="pick-ico" aria-hidden="true">' + catIconHtml(shop.cat) + '</span>' +
      '<span class="pick-copy">' +
        '<span class="pick-name">' + esc(shop.name) + '</span>' +
        '<span class="pick-meta">' + esc(hood.short) + ' · ' + esc(shop.station || '') + '</span>' +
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
    var stops = buildDay(hoodId, state.dur);
    var time = stopTimeFor(stops, catId);
    pickTitle.textContent = 'Change ' + catShort(catId).toLowerCase();
    pickSub.textContent = 'Your ' + time + ' slot — pick another salon, the rest of your day stays.';
    pickList.innerHTML =
      '<p class="pick-group"><span>In ' + esc(hood.short) + '</span><span>' + here.length + '</span></p>' +
      here.map(function (s) { return pickRowHtml(s, current); }).join('') +
      (elsewhere.length ? '<p class="pick-group"><span>Other neighbourhoods</span><span>' + elsewhere.length + '</span></p>' +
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
    renderDay(); renderExplore(); renderPicker();
    var time = stopTimeFor(buildDay(hoodId, state.dur), catId);
    closePicker();
    toast('My Day updated — ' + shop.name + ' at ' + time);
    track('timeline_pick', { hood: hoodId, cat: catId, name: shop.name, kind: 'picker' });
    refreshPdpIfOpen();
  }
  function shuffleSlot() {
    var hoodId = picker.hoodId, catId = picker.catId;
    var all = listForSlot(hoodId, catId).concat(catPool(catId, hoodId));
    if (all.length < 2) { toast('No other salon to shuffle to yet.'); return; }
    var cur = slotShop(hoodId, catId);
    var others = all.filter(function (s) { return !cur || s.id !== cur.id; });
    var pick = others[Math.floor(Math.random() * others.length)];
    state.picks[slotKey(hoodId, catId)] = pick.id;
    save();
    renderDay(); renderExplore(); renderPicker();
    toast('Shuffled — ' + pick.name);
    track('timeline_pick', { hood: hoodId, cat: catId, name: pick.name, kind: 'picker' });
  }
  function refreshPdpIfOpen() {
    if (pdpBackdrop.hidden || !pdpShopId || !SHOP[pdpShopId]) return;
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
    var stops = buildDay(state.hood, state.dur).filter(function (s) { return !!s.shop; });
    var shop = taxiKey && SHOP[taxiKey] ? SHOP[taxiKey] : null;
    if (shop && !stops.some(function (st) { return st.shop.id === shop.id; })) shop = null;
    if (!shop && stops.length) shop = stops[0].shop;
    if (!stops.length || !shop) { taxiCard.innerHTML = ''; taxiStops.innerHTML = ''; return; }
    taxiStops.innerHTML = stops.map(function (st) {
      var active = st.shop.id === shop.id;
      return '<button class="stop-chip' + (active ? ' is-active' : '') + '" type="button" data-tshop="' + esc(st.shop.id) + '" aria-pressed="' + active + '">' +
        '<span>' + fmtTime(st.start) + '</span> ' + esc(catShort(st.catId)) +
      '</button>';
    }).join('');
    var shopHood = HOOD[shop.hood] || hood;
    taxiCard.innerHTML =
      '<p class="taxi-lead">' + esc((D.ko && D.ko.driver && D.ko.driver.lead) || '기사님, 여기로 가주세요.') + '</p>' +
      '<p class="taxi-name ' + koNameSize(shop.ko) + '">' + esc(shop.ko) + '</p>' +
      '<p class="taxi-station">' + esc(shopHood.stationKo + ' ' + ((D.ko && D.ko.driver && D.ko.driver.near) || '근처')) + '</p>' +
      '<p class="taxi-en">' + esc(shop.name) + ' · ' + esc(shopHood.short) + ' · ' + esc(catShort(shop.cat)) + '</p>';
  }
  function openTaxi() {
    taxiKey = null;
    renderTaxi();
    lastFocus = document.activeElement;
    taxiBackdrop.hidden = false;
    syncSheetScroll();
    try { taxiSheet.focus({ preventScroll: true }); } catch (e) {}
    var stops = buildDay(state.hood, state.dur).filter(function (s) { return !!s.shop; });
    if (stops.length) track('driver_card_opened', { name: stops[0].shop.name, hood: state.hood });
  }
  function closeTaxi() {
    if (!taxiBackdrop || taxiBackdrop.hidden) return;
    taxiBackdrop.hidden = true;
    syncSheetScroll();
    restoreFocus();
  }

  /* ── Haetae tab (Branch C) ───────────────────────────────────────────── */
  var QUICK = ['Seongsu · 4 hours', 'Hongdae · half day', 'Skincare only'];
  var haetae = { started: false, plan: null, busy: false };

  var CAT_WORDS = [
    ['color', ['personal color', 'personal colour', 'colour analysis', 'color analysis', 'color test', 'colour test', 'palette', 'draping', '퍼스널컬러', '퍼컬', '컬러']],
    ['headspa', ['head spa', 'headspa', 'scalp', 'hair spa', 'skincare', 'skin care', '두피', '헤드스파']],
    ['nails', ['nails', 'nail', 'gel', 'manicure', '네일']],
    ['oliveyoung', ['olive young', 'oliveyoung', 'sunscreen', '올리브영']],
    ['makeup', ['makeup', 'make-up', 'make up', 'glam', '메이크업']],
    ['photo', ['photo', 'photos', 'portrait', 'headshot', 'profile shot', 'profile photo', '프로필', '촬영', '사진']]
  ];
  var HOOD_WORDS = [
    ['seongsu', ['seongsu', 'seong-su', '성수']],
    ['hongdae', ['hongdae', 'hongik', 'yeonnam', '홍대', '연남']],
    ['myeongdong', ['myeongdong', 'myeong-dong', '명동']],
    ['gangnam', ['gangnam', 'sinsa', 'apgujeong', 'cheongdam', '강남', '신사', '압구정', '청담']]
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
    var m = s.match(/\b(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h)\b/);
    if (m) out.hours = Math.max(0.5, Math.min(parseFloat(m[1]), 12));
    else if (/\bhalf a day\b|\bhalf day\b|\bhalf-day\b/.test(s)) out.hours = 4;
    else if (/\bfull day\b|\ball day\b/.test(s)) out.hours = 8;
    else if (/\bquick\b|\bbrief\b|\bshort\b/.test(s)) out.hours = 2;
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
    var skincareOnly = /\bskincare\b|\bskin care\b/.test(p.text) && p.cats.indexOf('headspa') > -1 && p.cats.length === 1;
    var durKey = haetaeDurFromHours(p.hours) || (state.dayBuilt ? state.dur : 'half');
    var cats;
    if (skincareOnly) {
      cats = ['headspa', 'oliveyoung'];
    } else if (p.cats.length) {
      cats = ORDER_ALL.filter(function (c) { return p.cats.indexOf(c) > -1; });
      // pad to a full 3-stop (or full-day) plan with the default order
      var want = durKey === 'full' ? 5 : 3;
      ORDER_ALL.forEach(function (c) {
        if (cats.length < want && cats.indexOf(c) < 0) cats.push(c);
      });
      cats = cats.slice(0, want);
      // put back in day order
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
        '<span class="chat-stop-copy"><span class="chat-stop-name">Olive Young</span><span class="chat-stop-meta">Skincare run</span></span>' +
      '</div>';
    }
    var shop = st.shop;
    var hood = HOOD[shop.hood] || { short: shop.hood };
    return '<div class="chat-stop">' +
      '<span class="chat-time">' + fmtTime(st.start) + '</span>' +
      '<span class="chat-stop-copy"><span class="chat-stop-name">' + esc(shop.name) + '</span>' +
      '<span class="chat-stop-meta">' + esc(catShort(shop.cat)) + ' · ' + esc(hood.short) + ' · ' + esc(shop.station || '') + '</span></span>' +
    '</div>';
  }
  function haetaeRespond(raw) {
    var p = parseQuery(raw);
    var hasSignal = !!(p.hood || p.cats.length || p.hours || p.wantsDm);
    track('haetae_prompt', { kind: p.wantsDm ? 'dm' : (p.hours ? 'hours' : (p.cats.length ? 'category' : (p.hood ? 'hood' : 'other'))) });
    if (!hasSignal) {
      return '<p>Tell me a <strong>neighbourhood</strong> and <strong>how long</strong> you have — for example “Seongsu, 4 hours”.</p>';
    }
    var plan = buildHaetaePlan(p);
    haetae.plan = plan;
    var hood = HOOD[plan.hoodId];
    var durLabel = (DUR_META[plan.durKey] || DUR_META.half).name.toLowerCase();
    var stops = plan.stops;
    var shopStops = stops.filter(function (s) { return !!s.shop; });
    var first = shopStops[0] ? shopStops[0].shop : null;
    track('plan_built', {
      hood: plan.hoodId, duration: plan.durKey, stops: stops.length,
      services: stops.map(function (s) { return s.catId; }).filter(function (c) { return c !== 'oliveyoung'; })
    });
    if (!stops.length || !first) {
      return '<p>I couldn’t find salons for that in <strong>' + esc(hood.short) + '</strong> yet. Try “Seongsu · half day” or another treatment.</p>';
    }
    var lead;
    if (p.wantsDm && !p.cats.length && !p.hours && !p.hood) {
      lead = 'Here’s a Korean DM for <strong>' + esc(first.name) + '</strong> (' + esc(hood.short) + ').';
    } else {
      lead = '<strong>' + esc(hood.short) + ' · ' + esc(durLabel) + '</strong> — ' + stops.length + ' stop' + (stops.length === 1 ? '' : 's') + ', ' + esc(dayRange(stops)) + ':';
    }
    var html = '<p>' + lead + '</p>' +
      '<div class="chat-plan">' + stops.map(chatStopHtml).join('') + '</div>' +
      '<div class="dm-box">' +
        '<p class="dm-head">Korean DM · ' + esc(first.name) + ' · ' + fmtTime(stops[0].start) + '</p>' +
        '<p class="dm-text">' + esc(dmFor(first, fmtTime(stops[0].start), 1)) + '</p>' +
        '<p class="dm-note">Replace [이름] with your name. The date is set for next week.</p>' +
      '</div>' +
      '<div class="chat-actions">' +
        '<button class="btn btn-sm btn-primary" type="button" data-action="dm" data-shop="' + esc(first.id) + '" data-src="haetae" data-time="' + fmtTime(stops[0].start) + '">Copy Korean DM</button>' +
        '<button class="btn btn-sm btn-soft" type="button" data-action="add-plan">Add to My Day</button>' +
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
    img.className = 'msg-bot-avatar'; img.src = 'assets/haetae-avatar.webp'; img.width = 32; img.height = 32; img.alt = '';
    var body = document.createElement('div');
    body.className = 'msg-bot-body';
    body.innerHTML = html;
    wrap.appendChild(img); wrap.appendChild(body);
    haetaeLog.appendChild(wrap);
    scrollLog();
  }
  function renderQuick(list) {
    if (!haetaeQuick) return;
    var items = (list && list.length) ? list : QUICK;
    haetaeQuick.innerHTML = items.map(function (q) {
      return '<button class="chip" type="button" data-ask="' + esc(q) + '">' + esc(q) + '</button>';
    }).join('');
  }
  function startChat() {
    if (haetae.started) return;
    haetae.started = true;
    appendBot('<p>Hi, I’m <strong>Haetae</strong>. Tell me <strong>where you’re staying</strong> and <strong>how long</strong> you have.</p>');
    renderQuick(QUICK);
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
    renderQuick(QUICK);
  }
  function addHaetaePlanToDay() {
    var plan = haetae.plan;
    if (!plan || !plan.stops || !plan.stops.length) { toast('Ask Haetae for a plan first.'); return; }
    state.hood = plan.hoodId;
    state.dur = plan.durKey;
    state.dayBuilt = true;
    var applied = 0;
    plan.stops.forEach(function (st) {
      if (st.shop) { state.picks[slotKey(plan.hoodId, st.catId)] = st.shop.id; applied++; }
    });
    save();
    showView('day');
    toast('Added to My Day — ' + applied + ' stop' + (applied === 1 ? '' : 's'));
    if (applied) track('timeline_pick', { hood: plan.hoodId, cat: plan.stops[0].catId, name: plan.stops[0].shop ? plan.stops[0].shop.name : '', kind: 'haetae' });
  }

  /* ── sheets: shared scroll lock / focus ──────────────────────────────── */
  function anySheetOpen() {
    return [pdpBackdrop, pickBackdrop, taxiBackdrop, optBackdrop].some(function (b) { return b && !b.hidden; });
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
    var showTabs = TAB_VIEWS.indexOf(v) > -1;
    if (tabbar) tabbar.hidden = !showTabs;
    var activeTab = v === 'day' || v === 'explore' ? 'day' : v;
    tabButtons.forEach(function (b) {
      var on = b.getAttribute('data-tab') === activeTab;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    if (v === 'home') { renderHome(); trackHomeView(); }
    else if (v === 'duration') renderDuration();
    else if (v === 'day') renderDay();
    else if (v === 'explore') renderExplore();
    else if (v === 'haetae') { if (!haetae.started) startChat(); scrollLog(); }
  }
  function showView(v, opts) {
    if (VIEWS.indexOf(v) < 0) v = 'home';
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
      if (state.view === 'home') u.searchParams.delete('view'); else u.searchParams.set('view', state.view);
      u.searchParams.set('hood', state.hood);
      if (state.view === 'duration' || state.view === 'day') u.searchParams.set('dur', state.dur); else u.searchParams.delete('dur');
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    } catch (e) {}
  }
  function openExploreFromDay(opts) {
    state.exScope = (opts && opts.scope) || 'hood';
    exQuery = '';
    if (exSearch) exSearch.value = '';
    if (exClear) exClear.hidden = true;
    showView('explore');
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
      copy(dmFor(shop, time, 1), 'Korean DM copied — swap [이름] for your name');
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
        // put this Explore salon into the matching slot of My Day
        state.picks[slotKey(state.hood, catId)] = shop.id;
        state.dayBuilt = true;
        save();
        closePdp();
        renderDay(); renderExplore();
        var time = stopTimeFor(buildDay(state.hood, state.dur), catId);
        toast('Added to My Day — ' + shop.name + ' at ' + time);
        track('timeline_pick', { hood: state.hood, cat: catId, name: shop.name, kind: 'explore' });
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
    brandBtn.addEventListener('click', function () { showView('home'); });
    window.addEventListener('scroll', function () {
      if (siteHead) siteHead.classList.toggle('is-scrolled', (window.scrollY || 0) > 4);
    }, { passive: true });

    // S1
    hoodGrid.addEventListener('click', function (e) {
      var card = e.target.closest('.hood-card');
      if (!card) return;
      startFromHome(card.getAttribute('data-hood'), 'hood');
    });
    if (ctaPlan) ctaPlan.addEventListener('click', function () {
      startFromHome(HOOD[state.hood] ? state.hood : 'seongsu', 'cta');
    });

    // S2
    durBack.addEventListener('click', function () { showView('home'); });
    durList.addEventListener('click', function (e) {
      var c = e.target.closest('.dur-card');
      if (!c) return;
      chooseDuration(c.getAttribute('data-dur'));
    });

    // bottom tabs
    tabButtons.forEach(function (b) {
      b.addEventListener('click', function () {
        var tab = b.getAttribute('data-tab');
        if (tab === 'home') { showView('home'); return; }
        if (tab === 'day') {
          if (state.dayBuilt) showView('day'); else showView('duration');
          return;
        }
        if (tab === 'haetae') { showView('haetae'); }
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

    // S3
    copyAll.addEventListener('click', copyAllDms);
    openTaxiBtn.addEventListener('click', openTaxi);
    seeAllBtn.addEventListener('click', function () { openExploreFromDay({ scope: 'hood' }); });
    if (moreOptsBtn) moreOptsBtn.addEventListener('click', function () {
      openExploreFromDay({ scope: 'hood' });
      openOptions();
    });

    // Explore
    if (exBack) exBack.addEventListener('click', function () { showView(state.dayBuilt ? 'day' : 'home'); });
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

    // delegated taps (PDP, explore rows, actions)
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-action]') : null;
      if (t) { handleAction(t, e); return; }
      var open = e.target && e.target.closest ? e.target.closest('[data-open]') : null;
      if (open) { openPdp(open.getAttribute('data-open'), state.view); return; }
      var oy = e.target && e.target.closest ? e.target.closest('[data-open-oy]') : null;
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

    // keyboard
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeOptions(); closeTaxi(); closePicker(); closePdp(); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var el = document.activeElement;
      if (el && el.classList && el.classList.contains('stop-card')) { e.preventDefault(); el.click(); }
    });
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

  /* ── initial state ───────────────────────────────────────────────────── */
  function readInitialState() {
    var saved = loadSaved();
    Object.keys(DEFAULTS).forEach(function (k) {
      if (saved[k] != null && typeof saved[k] === typeof DEFAULTS[k]) state[k] = saved[k];
    });
    if (!state.picks || typeof state.picks !== 'object') state.picks = {};
    if (!HOOD[state.hood]) state.hood = 'seongsu';
    if (!DAY_PLANS[state.dur]) state.dur = 'half';
    state.view = 'home';
    state.exScope = 'hood'; state.exCat = 'all'; state.exSort = 'recommended'; state.exOnline = false; state.exEn = false;

    var params = new URLSearchParams(location.search);
    var h = params.get('hood');
    if (h && HOOD[h]) state.hood = h;
    var d = params.get('dur');
    if (d && DAY_PLANS[d]) state.dur = d;
    var v = params.get('view');
    if (v && VIEWS.indexOf(v) > -1) {
      if (v === 'explore' || v === 'haetae' || v === 'day') state.dayBuilt = true;
      state.view = v;
    }
  }

  function boot() {
    bindEvents();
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
