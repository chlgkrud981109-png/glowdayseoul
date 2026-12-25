/* ════════════════════════════════════════════════════════════════════════
   Glow Day Seoul — Karrot-style preview app
   Vanilla JS. Catalog comes from GET /api/shops (KV-backed, built-in fallback),
   with data.js as the last-resort fallback when the API cannot be reached.
   ════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var D = window.GDS || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var ORDER = ['color', 'headspa', 'nails', 'oliveyoung', 'makeup', 'photo'];
  var START_MIN = 10 * 60;
  var WALK_MIN = 15;
  var KEY = 'gds.karrot.v1';
  var HOOD_KO_SHORT = { seongsu: '성수', hongdae: '홍대', myeongdong: '명동', gangnam: '신사' };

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
  var POPULAR_NAMES = ['ColorLover', 'Day’er Seongsu', 'LIU MAKEUP', 'Colour of You', 'THE SEOL:HA', 'Daylean Makeup', 'MyColorLab', 'MOCLOCK', 'ARGYOL', 'Colour Signal', 'Ocollor Sinsa', 'Scalpit'];
  var EN_URL = /creatrip\.com\/en|fresha\.com|\/en(?:\/|$)|^https?:\/\/en\./i;

  var ICONS = {
    palette: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18c1.4 0 2-1 2-2s-.4-2 1-2h2.2a3.8 3.8 0 0 0 3.8-4C21 8.3 17 3 12 3Z"/><circle cx="7.6" cy="12.4" r=".9" fill="currentColor" stroke="none"/><circle cx="9.6" cy="8.2" r=".9" fill="currentColor" stroke="none"/><circle cx="14" cy="7.2" r=".9" fill="currentColor" stroke="none"/></svg>',
    droplet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.2c3.1 3.9 5.8 6.4 5.8 9.8a5.8 5.8 0 0 1-11.6 0c0-3.4 2.7-5.9 5.8-9.8Z"/><path d="M9.4 13.4a2.7 2.7 0 0 0 2.6 2.7"/></svg>',
    sparkle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 3.5l1.7 4.1 4.1 1.7-4.1 1.7L11 15.1 9.3 11 5.2 9.3l4.1-1.7Z"/><path d="M18 14.5l.9 2.1 2.1.9-2.1.9L18 20.5l-.9-2.1-2.1-.9 2.1-.9Z"/></svg>',
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 8h13l-1 12.5h-11L5.5 8Z"/><path d="M9 8V6.2a3 3 0 0 1 6 0V8"/></svg>',
    lipstick: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 21V10.5L12 4.5l2.5 6V21Z"/><path d="M9.5 14.2h5"/><path d="M7.5 21h9"/></svg>',
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6.8" width="18" height="13.2" rx="3"/><circle cx="12" cy="13.2" r="3.4"/><path d="M8.2 6.8 9.6 4.6h4.8l1.4 2.2"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.6 9.2 16.8 19 7.4"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5.5v13M5.5 12h13"/></svg>',
    swap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h13M14.5 4.5 18 8l-3.5 3.5"/><path d="M20 16H7M9.5 12.5 6 16l3.5 3.5"/></svg>'
  };

  /* ── state ───────────────────────────────────────────────────────────── */
  var DEFAULTS = {
    hood: 'seongsu', lastHood: 'seongsu', view: 'timeline',
    filter: 'all', sort: 'recommended', query: '',
    picks: {}, taxiKey: null
  };
  var state = Object.assign({}, DEFAULTS);

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        hood: state.hood, lastHood: state.lastHood, view: state.view,
        filter: state.filter, sort: state.sort, picks: state.picks, taxiKey: state.taxiKey
      }));
    } catch (e) {}
  }

  /* ── catalog ─────────────────────────────────────────────────────────── */
  var CATALOG = null;
  var SHOPS = [];
  var SHOP = {};
  var HOOD = {};
  var CAT = {};
  var PRICE = {};
  (D.venues || []).forEach(function (v) { PRICE[v.name] = v.price; });

  function slug(s) {
    return String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }
  function enrichVenue(v, i) {
    var booking = v.bookingUrl || null;
    var popIdx = POPULAR_NAMES.indexOf(v.name);
    return {
      id: slug(v.name), name: v.name, ko: v.ko || '', hood: v.hood, cat: v.cat,
      station: v.station || '', note: v.note || '', ig: v.ig || null, bookingUrl: booking,
      online_booking: !!booking, dm_only: !booking && !!v.ig,
      en_ok: !!booking && EN_URL.test(booking),
      popular: popIdx > -1, pop_rank: popIdx > -1 ? popIdx + 1 : null,
      rating: null, review_count: null, order: i
    };
  }
  function fallbackCatalog() {
    return {
      source: 'data.js',
      meta: { review_data: false, note: 'Built-in list.' },
      neighborhoods: (D.neighborhoods || []).map(function (h) {
        return { id: h.id, name: h.name, short: h.short, ko: h.ko, station: h.station, stationShort: h.station.replace(' Station', ' Stn'), stationKo: h.stationKo, line: h.line, desc: h.desc, long: h.long };
      }),
      categories: (D.categories || []).map(function (c) {
        var icon = { color: 'palette', headspa: 'droplet', nails: 'sparkle', oliveyoung: 'bag', makeup: 'lipstick', photo: 'camera' }[c.id] || 'sparkle';
        return { id: c.id, name: c.name, short: c.short, ko: c.ko, duration: c.duration, booking: c.booking !== false, icon: icon, why: c.why, tip: c.tip, quizDesc: c.quizDesc };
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
        online_booking: !!booking, dm_only: !booking && !!s.ig,
        en_ok: s.en_ok === true, popular: s.popular === true, pop_rank: s.pop_rank != null ? s.pop_rank : null,
        rating: typeof s.rating === 'number' ? s.rating : null,
        review_count: typeof s.review_count === 'number' ? s.review_count : null,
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
    SHOP = {}; HOOD = {}; CAT = {};
    SHOPS.forEach(function (s) { SHOP[s.id] = s; });
    cat.neighborhoods.forEach(function (h) { HOOD[h.id] = h; });
    cat.categories.forEach(function (c) { CAT[c.id] = c; });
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
  // The salon sitting in this timeline slot — the user's own pick if one is saved, otherwise the default.
  function slotShop(hoodId, catId) {
    var chosenId = state.picks && state.picks[slotKey(hoodId, catId)];
    if (chosenId && SHOP[chosenId] && SHOP[chosenId].cat === catId) return SHOP[chosenId];
    return defaultPick(hoodId, catId);
  }
  function bestPick(hoodId, catId) { return slotShop(hoodId, catId); }
  function timelineHoodId() { return state.hood === 'all' ? (state.lastHood || 'seongsu') : state.hood; }
  // Every same-category salon outside this neighbourhood (all of Seoul), grouped by neighbourhood order.
  function catPool(catId, excludeHood) {
    var rank = {};
    (CATALOG ? CATALOG.neighborhoods : []).forEach(function (h, i) { rank[h.id] = i; });
    return SHOPS.filter(function (s) { return s.cat === catId && s.hood !== excludeHood; })
      .sort(function (a, b) { return (rank[a.hood] - rank[b.hood]) || (a.order - b.order); });
  }
  function inTimeline(shop) {
    if (!shop) return false;
    var cur = slotShop(timelineHoodId(), shop.cat);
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
  function catIcon(catId) { var c = CAT[catId]; return (c && ICONS[c.icon]) || ICONS.sparkle; }

  function timeForCat(hoodId, catId) {
    var t = START_MIN;
    for (var i = 0; i < ORDER.length; i++) {
      var id = ORDER[i];
      if (i > 0) t += WALK_MIN;
      if (id === catId) return fmtTime(t);
      t += (CAT[id] ? CAT[id].duration : 0);
    }
    return '11:00';
  }

  function dmFor(shop, party) {
    var tpl = D.dm && D.dm[shop.cat];
    if (!tpl) return '';
    var dateIso = isoDate(new Date(Date.now() + 7 * 864e5));
    var time = timeForCat(shop.hood, shop.cat);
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
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 3200);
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

  /* ── rendering: hood cards ───────────────────────────────────────────── */
  var hoodGrid = $('#hood-grid');
  var panelTimeline = $('#panel-timeline');
  var panelExplore = $('#panel-explore');
  var tabTimeline = $('#tab-timeline');
  var tabExplore = $('#tab-explore');
  var tlTitle = $('#tl-title'), tlSub = $('#tl-sub'), tlCount = $('#tl-count'), tlList = $('#tl-list');
  var areaRow = $('#area-row'), shopList = $('#shop-list'), resultsCount = $('#results-count');
  var sortSelect = $('#sort-select'), searchInput = $('#search-input'), searchClear = $('#search-clear');
  var emptyState = $('#empty-state'), emptyTitle = $('#empty-title'), emptySub = $('#empty-sub'), emptyReset = $('#empty-reset');
  var filterChips = $('#filter-chips');

  function renderHoods() {
    if (!hoodGrid) return;
    var html = CATALOG.neighborhoods.map(function (h) {
      var active = state.hood === h.id;
      var count = hoodShops(h.id).length;
      return '<button class="hood-card' + (active ? ' is-active' : '') + '" type="button" role="radio" aria-checked="' + active + '" data-hood="' + h.id + '">' +
        '<span class="hood-dot" aria-hidden="true">' + esc(HOOD_KO_SHORT[h.id] || h.ko) + '</span>' +
        '<span class="hood-copy"><span class="hood-name">' + esc(h.short) + '</span><span class="hood-meta">' + count + ' salons</span></span>' +
      '</button>';
    }).join('');
    hoodGrid.innerHTML = html;
  }

  /* ── rendering: shared shop card ─────────────────────────────────────── */
  function cardCoreHtml(shop) {
    var cat = CAT[shop.cat], hood = HOOD[shop.hood];
    var h = '<div class="shop-top">' +
      '<span class="cat-badge cat-' + shop.cat + '">' + catIcon(shop.cat) + esc(cat ? cat.short : shop.cat) + '</span>' +
      (shop.en_ok ? '<span class="pill-en">EN OK</span>' : '') +
    '</div>' +
    '<h4 class="shop-name">' + esc(shop.name) + '</h4>' +
    '<p class="shop-meta"><span>' + esc(hood ? hood.short : shop.hood) + '</span><span class="dot" aria-hidden="true">·</span><span>' + esc(shop.station) + '</span></p>' +
    '<p class="shop-note">' + esc(shop.note) + '</p>' +
    '<div class="shop-actions">' +
      '<button class="act act-primary" type="button" data-action="dm" data-shop="' + shop.id + '">Copy DM</button>' +
      (shop.bookingUrl ? '<a class="act" href="' + esc(shop.bookingUrl) + '" target="_blank" rel="noopener" data-action="book" data-shop="' + shop.id + '">Book</a>' : '') +
      (shop.ig ? '<a class="act" href="https://ig.me/m/' + encodeURIComponent(shop.ig) + '" target="_blank" rel="noopener" data-action="ig" data-shop="' + shop.id + '">Instagram</a>' : '') +
      '<a class="act" href="' + esc(naverUrl(shop)) + '" target="_blank" rel="noopener" data-action="map" data-shop="' + shop.id + '">Map</a>' +
    '</div>';
    return h;
  }
  function timelinePillHtml(shop) {
    var on = inTimeline(shop);
    var time = timeForCat(timelineHoodId(), shop.cat);
    var catName = CAT[shop.cat] ? CAT[shop.cat].short : shop.cat;
    return '<div class="tl-pill-row">' +
      '<button class="tl-pill' + (on ? ' is-in' : '') + '" type="button" data-action="' + (on ? 'goto-timeline' : 'add-timeline') + '" data-shop="' + shop.id + '" aria-pressed="' + on + '" aria-label="' + (on ? 'In your 1-Day Timeline — open it' : 'Add ' + esc(shop.name) + ' to your 1-Day Timeline') + '">' +
        (on ? ICONS.check : ICONS.plus) + '<span>' + (on ? 'In Timeline' : 'Add to Timeline') + '</span>' +
      '</button>' +
      '<span class="tl-pill-meta">' + (on ? '' : '→ ') + esc(time) + ' · ' + esc(catName) + '</span>' +
    '</div>';
  }
  function changePillHtml(shop) {
    var total = SHOPS.filter(function (s) { return s.cat === shop.cat; }).length;
    return '<div class="tl-change-row">' +
      '<button class="change-pill" type="button" data-action="change-salon" data-cat="' + shop.cat + '" aria-haspopup="dialog" aria-controls="pick-sheet" aria-label="Change salon in this stop — ' + total + ' options across Seoul">' +
        ICONS.swap + '<span>Change salon</span><span class="change-count">' + total + ' options</span>' +
      '</button>' +
    '</div>';
  }
  function shopCardHtml(shop, opts) {
    opts = opts || {};
    var h = '<article class="shop-card" data-card="' + shop.id + '">' + cardCoreHtml(shop);
    if (opts.timelinePill) h += timelinePillHtml(shop);
    if (opts.change) h += changePillHtml(shop);
    h += '</article>';
    return h;
  }
  function oyWhere(hood) { return hood.id === 'myeongdong' ? 'Myeongdong flagship · 40 min' : 'Nearest store · 40 min'; }
  function oyCardHtml(hood) {
    var cat = CAT.oliveyoung;
    return '<article class="shop-card">' +
      '<div class="shop-top"><span class="cat-badge cat-oliveyoung">' + ICONS.bag + 'Olive Young</span><span class="pill-muted">No booking</span></div>' +
      '<h4 class="shop-name">Olive Young haul</h4>' +
      '<p class="shop-meta"><span>' + esc(hood.short) + '</span><span class="dot" aria-hidden="true">·</span><span>' + esc(oyWhere(hood)) + '</span></p>' +
      '<p class="shop-note">' + esc(cat ? cat.tip : 'Bring your passport for the tax refund at the counter.') + '</p>' +
      '<div class="shop-actions"><a class="act" href="https://map.naver.com/p/search/' + encodeURIComponent('올리브영 ' + hood.ko) + '" target="_blank" rel="noopener" data-action="oymap">Map</a></div>' +
    '</article>';
  }

  /* ── rendering: timeline ─────────────────────────────────────────────── */
  function timelineFor(hoodId) {
    var t = START_MIN, out = [];
    ORDER.forEach(function (catId, i) {
      var cat = CAT[catId];
      if (!cat) return;
      if (i > 0) t += WALK_MIN;
      var shop = catId === 'oliveyoung' ? null : bestPick(hoodId, catId);
      out.push({ cat: cat, shop: shop, start: t, end: t + cat.duration });
      t += cat.duration;
    });
    return out;
  }
  function renderTimeline() {
    if (!tlList) return;
    var hoodId = state.hood === 'all' ? (state.lastHood || 'seongsu') : state.hood;
    var hood = HOOD[hoodId];
    if (!hood) return;
    var stops = timelineFor(hoodId);
    if (!stops.length) return;
    tlTitle.textContent = 'Your ' + hood.short + ' day';
    tlSub.textContent = stops.length + ' stops · ' + fmtTime(stops[0].start) + ' – ' + fmtTime(stops[stops.length - 1].end);
    tlCount.textContent = stops.length + ' stops';
    tlList.innerHTML = stops.map(function (stop, i) {
      var body;
      if (stop.cat.id === 'oliveyoung') body = oyCardHtml(hood);
      else if (stop.shop) body = shopCardHtml(stop.shop, { change: true });
      else body = '<article class="shop-card"><p class="shop-note">No pick listed yet in ' + esc(hood.short) + '.</p></article>';
      return '<li class="tl-stop" data-cat="' + stop.cat.id + '">' +
        '<div class="tl-rail"><span class="tl-time">' + fmtTime(stop.start) + '</span><span class="tl-dot" aria-hidden="true">' + (i + 1) + '</span><span class="tl-dur">' + stop.cat.duration + 'm</span></div>' +
        '<div class="tl-body">' + body + '</div>' +
      '</li>';
    }).join('');
  }

  /* ── rendering: explore ──────────────────────────────────────────────── */
  function searchHay(s) {
    return [s.name, s.ko, s.station, s.note, s.ig || '', CAT_SEARCH[s.cat] || '', HOOD_SEARCH[s.hood] || '',
      s.en_ok ? 'en ok english' : '', s.online_booking ? 'online booking book' : '', s.dm_only ? 'ig dm only dm' : ''].join(' ').toLowerCase();
  }
  function recScore(s) { return (s.popular ? 3 : 0) + (s.en_ok ? 2 : 0) + (s.online_booking ? 1 : 0) + (s.ig ? 1 : 0); }
  function popScore(s) {
    if (s.rating != null && s.review_count != null) return 100000 + s.rating * Math.log(1 + s.review_count) * 1000;
    if (s.popular) return 1000 - (s.pop_rank || 99);
    return 0;
  }
  function priceLow(s) { var p = PRICE[s.name]; return p && p[0] != null ? p[0] : 999999; }
  function sortShops(list, sort) {
    var arr = list.slice();
    if (sort === 'az') arr.sort(function (a, b) { return a.name.localeCompare(b.name); });
    else if (sort === 'online') arr.sort(function (a, b) { return (b.online_booking - a.online_booking) || (b.en_ok - a.en_ok) || (recScore(b) - recScore(a)) || (a.order - b.order); });
    else if (sort === 'dm') arr.sort(function (a, b) { return (b.dm_only - a.dm_only) || ((b.ig ? 1 : 0) - (a.ig ? 1 : 0)) || (recScore(b) - recScore(a)) || (a.order - b.order); });
    else if (sort === 'popular') arr.sort(function (a, b) { return (popScore(b) - popScore(a)) || (recScore(b) - recScore(a)) || (a.order - b.order); });
    else arr.sort(function (a, b) { return (recScore(b) - recScore(a)) || (a.order - b.order); });
    return arr;
  }
  function renderAreaRow() {
    if (!areaRow) return;
    var rows = [{ id: 'all', short: 'All Seoul' }].concat(CATALOG.neighborhoods.map(function (h) { return { id: h.id, short: h.short }; }));
    areaRow.innerHTML = rows.map(function (r) {
      var active = state.hood === r.id;
      return '<button class="area-chip' + (active ? ' is-active' : '') + '" type="button" data-area="' + r.id + '" aria-pressed="' + active + '">' + esc(r.short) + '</button>';
    }).join('');
  }
  function exploreResults() {
    var q = (state.query || '').trim().toLowerCase();
    var tokens = q ? q.split(/\s+/) : [];
    var list = SHOPS.filter(function (s) {
      if (state.hood !== 'all' && s.hood !== state.hood) return false;
      if (state.filter === 'online' && !s.online_booking) return false;
      if (state.filter === 'dm' && !s.dm_only) return false;
      if (state.filter === 'en' && !s.en_ok) return false;
      if (tokens.length) {
        var hay = searchHay(s);
        for (var i = 0; i < tokens.length; i++) if (hay.indexOf(tokens[i]) < 0) return false;
      }
      return true;
    });
    return sortShops(list, state.sort);
  }
  function renderExplore() {
    if (!shopList) return;
    renderAreaRow();
    $$('.chip', filterChips).forEach(function (c) {
      var on = c.getAttribute('data-filter') === state.filter;
      c.classList.toggle('is-active', on);
      c.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (sortSelect) sortSelect.value = state.sort;
    if (searchInput && searchInput.value !== state.query) searchInput.value = state.query;
    if (searchClear) searchClear.hidden = !state.query;

    var list = exploreResults();
    var count = list.length;
    resultsCount.textContent = count + (count === 1 ? ' salon' : ' salons');

    if (!count) {
      shopList.innerHTML = '';
      emptyState.hidden = false;
      var q = (state.query || '').trim();
      var hoodShort = state.hood !== 'all' && HOOD[state.hood] ? HOOD[state.hood].short : 'Seoul';
      if (q && /olive\s?young|올리브영/i.test(q)) {
        emptyTitle.textContent = 'Olive Young isn’t a bookable salon.';
        emptySub.textContent = 'It’s the shop stop on your 1-Day Timeline — open the timeline to add it to the day.';
        emptyReset.textContent = 'Open 1-Day Timeline';
        emptyReset.setAttribute('data-reset', 'timeline');
      } else if (q && state.hood !== 'all') {
        emptyTitle.textContent = 'No salons match “' + q + '” in ' + hoodShort + '.';
        emptySub.textContent = 'Try searching all of Seoul, or a different word.';
        emptyReset.textContent = 'Search all Seoul';
        emptyReset.setAttribute('data-reset', 'all');
      } else {
        emptyTitle.textContent = q ? 'No salons match “' + q + '”.' : 'No salons with this filter here.';
        emptySub.textContent = 'Try a different word or show every salon in Seoul.';
        emptyReset.textContent = 'Show all salons';
        emptyReset.setAttribute('data-reset', 'clear');
      }
      return;
    }
    emptyState.hidden = true;
    shopList.innerHTML = list.map(function (s) { return '<li>' + shopCardHtml(s, { timelinePill: true }) + '</li>'; }).join('');
  }

  /* ── view + hood switching ───────────────────────────────────────────── */
  function applyView() {
    var explore = state.view === 'explore';
    if (panelTimeline) panelTimeline.hidden = explore;
    if (panelExplore) panelExplore.hidden = !explore;
    if (tabTimeline) {
      tabTimeline.classList.toggle('is-active', !explore);
      tabTimeline.setAttribute('aria-selected', String(!explore));
      tabTimeline.tabIndex = explore ? -1 : 0;
    }
    if (tabExplore) {
      tabExplore.classList.toggle('is-active', explore);
      tabExplore.setAttribute('aria-selected', String(explore));
      tabExplore.tabIndex = explore ? 0 : -1;
    }
  }
  function syncUrl() {
    try {
      var u = new URL(location.href);
      u.searchParams.set('hood', state.hood);
      u.searchParams.set('view', state.view);
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    } catch (e) {}
  }
  function refresh() {
    renderHoods();
    renderTimeline();
    renderExplore();
    applyView();
  }
  function setHood(id, fromUser) {
    if (id !== 'all' && !HOOD[id]) return;
    state.hood = id;
    if (id !== 'all') state.lastHood = id;
    if (id === 'all' && state.view === 'timeline') state.view = 'explore';
    save(); syncUrl(); refresh();
    if (fromUser && id !== 'all') track('hood_select', { hood: id });
  }
  function setView(view, fromUser) {
    if (view !== 'timeline' && view !== 'explore') return;
    if (view === 'timeline' && state.hood === 'all') state.hood = state.lastHood || 'seongsu';
    state.view = view;
    save(); syncUrl(); refresh();
    if (fromUser) track('view_switch', { kind: view });
  }

  /* ── taxi driver sheet ───────────────────────────────────────────────── */
  var taxiBackdrop = $('#taxi-backdrop'), taxiSheet = $('#taxi-sheet'), taxiStops = $('#taxi-stops'), taxiCard = $('#taxi-card');
  var taxiOpenBtn = $('#taxi-open');
  var lastFocus = null;

  // state.taxiKey holds a shop id (set when Map is tapped on a card, or by a stop chip)
  function timelineStopShops(hoodId) {
    return timelineFor(hoodId).filter(function (st) { return st.shop; }).map(function (st) { return st.shop; });
  }
  function taxiShop() {
    var s = state.taxiKey && SHOP[state.taxiKey];
    if (!s) return null;
    // in the timeline view the driver card only targets the salons on today's timeline
    // (which can include a salon picked from another neighbourhood)
    if (state.view === 'timeline' && state.hood !== 'all') {
      var ids = timelineStopShops(state.hood).map(function (x) { return x.id; });
      if (ids.indexOf(s.id) < 0) return null;
    }
    return s;
  }
  function taxiHoodId() {
    if (state.view === 'timeline' && state.hood !== 'all') return state.hood;
    var s = taxiShop();
    if (s) return s.hood;
    return state.hood !== 'all' ? state.hood : (state.lastHood || 'seongsu');
  }
  function koNameSize(ko) {
    var n = String(ko || '').replace(/\s/g, '').length;
    return n <= 4 ? 'is-xl' : (n <= 6 ? 'is-lg' : 'is-md');
  }
  function renderTaxi() {
    if (!taxiStops) return;
    var hoodId = taxiHoodId();
    var hood = HOOD[hoodId];
    if (!hood) return;
    var shop = taxiShop();
    if (!shop) {
      // default: the first timeline stop of this hood (Personal colour)
      var stopsAll = timelineFor(hoodId).filter(function (s) { return s.shop; });
      shop = stopsAll.length ? stopsAll[0].shop : null;
    }
    if (!shop) { taxiCard.innerHTML = ''; return; }
    var stops = timelineFor(hoodId).filter(function (s) { return s.shop; });
    taxiStops.innerHTML = stops.map(function (st) {
      var active = st.shop.id === shop.id;
      return '<button class="taxi-stop' + (active ? ' is-active' : '') + '" type="button" data-tshop="' + st.shop.id + '" aria-pressed="' + active + '">' +
        '<span class="taxi-stop-cat">' + esc(st.cat.short) + '</span>' +
        '<span class="taxi-stop-name">' + esc(st.shop.name) + '</span>' +
      '</button>';
    }).join('');
    var catId = shop.cat;
    // a stop picked from another neighbourhood uses that salon's own station
    var shopHood = HOOD[shop.hood] || hood;
    taxiCard.innerHTML =
      '<p class="taxi-lead">' + esc((D.ko && D.ko.driver && D.ko.driver.lead) || '기사님, 여기로 가주세요.') + '</p>' +
      '<p class="taxi-name ' + koNameSize(shop.ko) + '">' + esc(shop.ko) + '</p>' +
      '<p class="taxi-station">' + esc(shopHood.stationKo + ' ' + ((D.ko && D.ko.driver && D.ko.driver.near) || '근처')) + '</p>' +
      '<p class="taxi-en">' + esc(shop.name) + ' · ' + esc(shopHood.short) + ' · ' + esc(CAT[catId] ? CAT[catId].short : catId) + '</p>';
  }
  function syncSheetScroll() {
    var anyOpen = [taxiBackdrop, haetaeBackdrop, pickBackdrop].some(function (b) { return b && !b.hidden; });
    document.body.style.overflow = anyOpen ? 'hidden' : '';
    document.body.classList.toggle('sheet-open', anyOpen);
  }
  function openTaxi() {
    lastFocus = document.activeElement;
    renderTaxi();
    taxiBackdrop.hidden = false;
    syncSheetScroll();
    try { taxiSheet.focus({ preventScroll: true }); } catch (e) {}
    var s = taxiShop();
    if (!s) {
      var h = taxiHoodId();
      var st = timelineFor(h).filter(function (x) { return x.shop; });
      s = st.length ? st[0].shop : null;
    }
    if (s) track('driver_card_opened', { name: s.name, hood: s.hood });
  }
  function closeTaxi() {
    if (!taxiBackdrop || taxiBackdrop.hidden) return;
    taxiBackdrop.hidden = true;
    syncSheetScroll();
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }

  /* ── Change salon sheet (every timeline stop is swappable) ───────────── */
  var pickBackdrop = $('#pick-backdrop'), pickSheet = $('#pick-sheet'), pickList = $('#pick-list');
  var pickTitle = $('#pick-title'), pickSub = $('#pick-sub');
  var picker = { hoodId: null, catId: null };

  function pickRowHtml(shop, current) {
    var hood = HOOD[shop.hood], active = !!current && current.id === shop.id;
    return '<button class="pick-row' + (active ? ' is-active' : '') + '" type="button" role="radio" aria-checked="' + active + '" data-pick="' + shop.id + '">' +
      '<span class="pick-ico cat-' + shop.cat + '" aria-hidden="true">' + catIcon(shop.cat) + '</span>' +
      '<span class="pick-copy">' +
        '<span class="pick-name">' + esc(shop.name) + '</span>' +
        '<span class="pick-meta">' + esc(hood ? hood.short : shop.hood) + ' · ' + esc(shop.station) + (shop.en_ok ? ' · EN OK' : '') + '</span>' +
        '<span class="pick-note">' + esc(shop.note) + '</span>' +
      '</span>' +
      '<span class="pick-check" aria-hidden="true">' + (active ? ICONS.check : '') + '</span>' +
    '</button>';
  }
  function renderPicker() {
    var hoodId = picker.hoodId, catId = picker.catId;
    var hood = HOOD[hoodId], cat = CAT[catId];
    if (!hood || !cat) return;
    var current = slotShop(hoodId, catId);
    var here = listForSlot(hoodId, catId);
    var elsewhere = catPool(catId, hoodId);
    pickTitle.textContent = 'Change ' + cat.short + ' in ' + hood.short;
    pickSub.textContent = 'Pick any salon for the ' + timeForCat(hoodId, catId) + ' slot. The rest of your day stays the same.';
    pickList.innerHTML =
      '<p class="pick-group"><span>In ' + esc(hood.short) + '</span><span class="pick-group-count">' + here.length + '</span></p>' +
      here.map(function (s) { return pickRowHtml(s, current); }).join('') +
      '<p class="pick-group"><span>Other neighbourhoods</span><span class="pick-group-count">' + elsewhere.length + '</span></p>' +
      elsewhere.map(function (s) { return pickRowHtml(s, current); }).join('');
  }
  function openPicker(catId) {
    var hoodId = timelineHoodId();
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
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }
  function pickSalon(shopId) {
    var shop = SHOP[shopId];
    if (!shop || !picker.hoodId || !picker.catId) return;
    var hoodId = picker.hoodId, catId = picker.catId;
    state.picks[slotKey(hoodId, catId)] = shop.id;
    save(); renderTimeline(); renderExplore();
    closePicker();
    toast('Timeline updated — ' + shop.name + ' at ' + timeForCat(hoodId, catId));
    track('timeline_pick', { hood: hoodId, cat: catId, name: shop.name, kind: 'picker' });
  }
  function addToTimeline(shop) {
    var tlHood = timelineHoodId();
    if (!HOOD[tlHood] || !shop) return;
    state.picks[slotKey(tlHood, shop.cat)] = shop.id;
    save(); renderTimeline(); renderExplore();
    toast('Added to your ' + HOOD[tlHood].short + ' day — ' + shop.name + ' at ' + timeForCat(tlHood, shop.cat));
    track('timeline_pick', { hood: tlHood, cat: shop.cat, name: shop.name, kind: 'explore' });
  }
  function gotoStop(shop) {
    if (state.hood === 'all') state.hood = timelineHoodId();
    setView('timeline', true);
    setTimeout(function () {
      var el = tlList.querySelector('.tl-stop[data-cat="' + shop.cat + '"]');
      if (!el) return;
      try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { el.scrollIntoView(); }
      el.classList.add('is-flash');
      setTimeout(function () { el.classList.remove('is-flash'); }, 1800);
    }, 40);
  }

  /* ── Haetae chat ─────────────────────────────────────────────────────── */
  var haetaeBackdrop = $('#haetae-backdrop'), haetaeSheet = $('#haetae-sheet');
  var haetaeLog = $('#haetae-log'), haetaeQuick = $('#haetae-quick'), haetaeForm = $('#haetae-form');
  var haetaeInput = $('#haetae-input'), haetaeSend = $('#haetae-send'), haetaeFab = $('#haetae-fab');

  var chat = { started: false, lastShopId: null, cat: null, hood: null, party: 1, busy: false };
  var BASE_QUICK = ['3 hours in Seongsu?', 'Head spa in Hongdae', 'Write Korean DM for 2'];

  var CAT_WORDS = [
    ['color', ['personal color', 'personal colour', 'colour analysis', 'color analysis', 'color test', 'colour test', 'palette', 'draping', '퍼스널컬러', '퍼컬', '컬러']],
    ['headspa', ['head spa', 'headspa', 'scalp', 'hair spa', '두피', '헤드스파']],
    ['nails', ['nails', 'nail', 'gel', 'manicure', '네일']],
    ['oliveyoung', ['olive young', 'oliveyoung', 'skincare', 'sunscreen', '올리브영']],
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
  function wordNum(w) {
    var map = { one: 1, solo: 1, 'just me': 1, myself: 1, couple: 2, 'two of us': 2, 'a couple': 2, 'girls trip': 2, two: 2, three: 3, four: 4, five: 5, six: 6 };
    var n = parseInt(w, 10);
    if (Number.isFinite(n)) return Math.max(1, Math.min(n, 6));
    return map[w] || null;
  }
  function parseQuery(raw) {
    var s = ' ' + String(raw || '').toLowerCase().replace(/[?!.,]/g, ' ').replace(/\s+/g, ' ') + ' ';
    var out = { hood: null, cats: [], party: null, hours: null, wantsDm: false, online: false, dmOnly: false, english: false, cheap: false, premium: false, text: s };
    HOOD_WORDS.forEach(function (pair) {
      if (out.hood) return;
      for (var i = 0; i < pair[1].length; i++) if (hasPhrase(s, pair[1][i])) { out.hood = pair[0]; return; }
    });
    CAT_WORDS.forEach(function (pair) {
      for (var i = 0; i < pair[1].length; i++) {
        if (hasPhrase(s, pair[1][i])) { if (out.cats.indexOf(pair[0]) < 0) out.cats.push(pair[0]); break; }
      }
    });
    // "profile photo" is photo, not makeup — no overlap to fix here
    var m = s.match(/\b(?:for|party of|group of)\s+(\d+|one|two|three|four|five|six|a couple|couple|solo)\b/);
    if (!m) m = s.match(/\b(\d+|one|two|three|four|five|six)\s*(?:people|persons?|pax|guests?|friends?|of us|girls|women|명)\b/);
    if (!m) m = s.match(/\b(solo|just me|myself|couple|two of us|girls trip)\b/);
    if (m) out.party = wordNum(m[1]);
    m = s.match(/\b(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h)\b/);
    if (m) out.hours = Math.max(0.5, Math.min(parseFloat(m[1]), 12));
    else if (/\bhalf a day\b|\bhalf day\b/.test(s)) out.hours = 4;
    else if (/\bfull day\b|\ball day\b/.test(s)) out.hours = 8;
    else if (/\bquick\b|\bbrief\b|\bshort\b/.test(s)) out.hours = 2;
    else if (/\bmorning\b|\bafternoon\b/.test(s)) out.hours = 3;

    out.wantsDm = /\b(?:write|draft|copy|prepare|make|need|ready)\b.{0,26}\b(?:dm|direct message|message|text|korean)\b/.test(s) ||
      /\bkorean\s+(?:dm|message|text)\b/.test(s) || /\bdm\s+(?:for|to)\b/.test(s);
    out.online = /\bonline\b|\bbook online\b|\breserve online\b/.test(s);
    out.dmOnly = /\bdm only\b|\bdm-only\b|\binstagram only\b/.test(s);
    out.english = /\benglish\b|\ben ok\b|\bno korean\b/.test(s);
    out.cheap = /\bcheap\b|\bbudget\b|\baffordable\b|\binexpensive\b/.test(s);
    out.premium = /\bpremium\b|\bluxury\b|\bhigh-end\b|\bhigh end\b|\bsplurge\b/.test(s);
    return out;
  }
  function intentKind(p) {
    if (p.wantsDm) return 'dm';
    if (p.hours) return 'hours';
    if (p.cats.length) return p.cats.length > 1 ? 'multi' : 'category';
    if (p.hood) return 'hood';
    if (p.party) return 'party';
    if (/^(hi|hello|hey|help|what)\b|안녕/.test(p.text.trim())) return 'greeting';
    return 'other';
  }

  function applyPickFilters(list, p) {
    var out = list.slice();
    if (p.online) out = out.filter(function (s) { return s.online_booking; });
    if (p.dmOnly) out = out.filter(function (s) { return s.dm_only; });
    if (p.english) out = out.filter(function (s) { return s.en_ok; });
    if (p.cheap) out.sort(function (a, b) { return priceLow(a) - priceLow(b); });
    else if (p.premium) out.sort(function (a, b) { return priceLow(b) - priceLow(a); });
    else out = sortShops(out, 'recommended');
    return out;
  }

  function chatCardHtml(shop) {
    return '<div class="chat-pick">' + cardCoreHtml(shop) + '</div>';
  }
  function dmBlockHtml(shop, party) {
    var text = dmFor(shop, party);
    var h = '<div class="chat-dm">' +
      '<div class="chat-dm-head">Korean DM · ' + esc(shop.name) + ' · ' + party + (party === 1 ? ' person' : ' people') + '</div>' +
      '<p class="chat-dm-text">' + esc(text) + '</p>' +
      '<div class="chat-dm-actions">' +
        '<button class="act act-primary act-sm" type="button" data-action="dm" data-shop="' + shop.id + '" data-party="' + party + '" data-src="haetae">Copy Korean DM</button>' +
        (shop.ig ? '<a class="act act-sm" href="https://ig.me/m/' + encodeURIComponent(shop.ig) + '" target="_blank" rel="noopener" data-action="ig" data-shop="' + shop.id + '">Open Instagram</a>' : '') +
        (shop.bookingUrl ? '<a class="act act-sm" href="' + esc(shop.bookingUrl) + '" target="_blank" rel="noopener" data-action="book" data-shop="' + shop.id + '">Book</a>' : '') +
      '</div>' +
      '<p class="muted" style="margin:8px 0 0">Swap [이름] for your name. The date is set for next week — change it if your day is different.</p>' +
    '</div>';
    return h;
  }
  function followupsHtml(list) {
    if (!list || !list.length) return '';
    return '<div class="chat-followups">' + list.map(function (q) {
      return '<button class="chat-chip" type="button" data-ask="' + esc(q) + '">' + esc(q) + '</button>';
    }).join('') + '</div>';
  }
  function remember(shop, party, hoodId) {
    if (shop) { chat.lastShopId = shop.id; chat.cat = shop.cat; chat.hood = shop.hood; }
    else if (hoodId) chat.hood = hoodId;
    if (party) chat.party = party;
  }

  function answerDm(p) {
    var hoodId = p.hood || chat.hood || (state.hood !== 'all' ? state.hood : 'seongsu');
    if (!HOOD[hoodId]) hoodId = 'seongsu';
    var party = p.party || chat.party || 1;
    var catId = p.cats[0] || null;
    var shop = null;
    if (catId) shop = bestPick(hoodId, catId);
    if (!shop && !catId && chat.lastShopId && SHOP[chat.lastShopId]) shop = SHOP[chat.lastShopId];
    if (!shop) { catId = catId || 'color'; shop = bestPick(hoodId, catId); }
    if (!shop) {
      for (var i = 0; i < ORDER.length && !shop; i++) shop = bestPick(hoodId, ORDER[i]);
    }
    if (!shop) return { html: '<p>I couldn’t find a salon to write that DM for. Try a neighbourhood like <strong>Seongsu</strong>.</p>' + followupsHtml(BASE_QUICK), quick: BASE_QUICK };
    remember(shop, party, hoodId);
    var hood = HOOD[shop.hood], cat = CAT[shop.cat];
    var html = '<p>Here’s a Korean DM for <strong>' + party + (party === 1 ? ' person' : ' people') + '</strong> at <strong>' + esc(shop.name) + '</strong> (' + esc(shop.ko) + ' · ' + esc(cat ? cat.short : shop.cat) + ', ' + esc(hood ? hood.short : shop.hood) + '). Copy it and paste it into Instagram DM, or use the booking button.</p>' +
      dmBlockHtml(shop, party);
    var quick = ['color', 'headspa', 'nails', 'makeup', 'photo'].filter(function (c) { return c !== shop.cat; }).slice(0, 4).map(function (c) {
      return 'Write DM for ' + (CAT[c] ? CAT[c].short.toLowerCase() : c);
    });
    return { html: html + followupsHtml(quick), quick: quick };
  }

  function routeForHours(hoodId, hours, cats) {
    var budget = Math.round(hours * 60);
    var order = (cats && cats.length) ? ORDER.filter(function (c) { return cats.indexOf(c) > -1; }) : ORDER.slice();
    var acc = 0, stops = [];
    for (var i = 0; i < order.length; i++) {
      var cat = CAT[order[i]];
      if (!cat) continue;
      var cost = cat.duration + (stops.length ? WALK_MIN : 0);
      if (acc + cost > budget) continue;
      var shop = cat.id === 'oliveyoung' ? null : bestPick(hoodId, cat.id);
      if (cat.id !== 'oliveyoung' && !shop) continue;
      acc += cost;
      stops.push({ cat: cat, shop: shop, start: START_MIN + acc - cat.duration });
      if (acc >= budget) break;
    }
    return { stops: stops, minutes: acc, budget: budget };
  }

  function answerPicks(p) {
    var hoodId = p.hood || chat.hood || (state.hood !== 'all' ? state.hood : null) || state.lastHood || 'seongsu';
    if (!HOOD[hoodId]) hoodId = 'seongsu';
    var hood = HOOD[hoodId];
    var party = p.party || chat.party || 1;

    /* 1) time-boxed route */
    if (p.hours && !p.cats.length) {
      var r = routeForHours(hoodId, p.hours, p.cats);
      if (!r.stops.length) {
        var q1 = ['Gel nails in ' + hood.short, 'Head spa in ' + hood.short, 'Full day in ' + hood.short];
        return { html: '<p>' + esc(p.hours) + ' hours is tight for a salon stop in <strong>' + esc(hood.short) + '</strong> — even the quickest one needs about 45 minutes plus the walk. If you can stretch to 2 hours, nails or a head spa fit.</p>' + followupsHtml(q1), quick: q1 };
      }
      var names = r.stops.map(function (s) { return s.cat.short; }).join(' → ');
      var endT = fmtTime(START_MIN + r.minutes);
      var first = r.stops[0].shop || (r.stops[1] && r.stops[1].shop) || null;
      remember(first, party, hoodId);
      var html = '<p>With <strong>' + esc(p.hours) + (p.hours === 1 ? ' hour' : ' hours') + '</strong> in <strong>' + esc(hood.short) + '</strong>, I’d do <strong>' + esc(names) + '</strong> — ' + fmtTime(START_MIN) + ' to ' + esc(endT) + ', with a ' + WALK_MIN + '-min walk between stops. Here’s your pick' + (r.stops.length > 1 ? ' for each' : '') + ':</p>' +
        '<div class="chat-picks">' + r.stops.map(function (s) {
          if (s.shop) return chatCardHtml(s.shop);
          return '<div class="chat-pick"><div class="shop-top"><span class="cat-badge cat-oliveyoung">' + ICONS.bag + 'Olive Young</span><span class="pill-muted">No booking</span></div><h4 class="shop-name">Olive Young haul</h4><p class="shop-note">' + esc(s.cat.tip) + '</p></div>';
        }).join('') + '</div>';
      if (first) html += dmBlockHtml(first, party);
      var q = ['Full day in ' + hood.short];
      r.stops.slice(0, 2).forEach(function (s) { if (s.shop) q.push(s.cat.short + ' in ' + hood.short); });
      q.push('Write Korean DM for ' + (party > 1 ? party : 2));
      q = q.slice(0, 4);
      return { html: html + followupsHtml(q), quick: q };
    }

    /* 2) category (optionally in a hood) */
    if (p.cats.length) {
      var wantedFilter = p.online || p.dmOnly || p.english;
      var list = SHOPS.filter(function (s) { return s.hood === hoodId && p.cats.indexOf(s.cat) > -1; });
      list = applyPickFilters(list, p);
      var note = '';
      var fellBack = false;
      if (!list.length && wantedFilter) {
        fellBack = true;
        note = '<p class="muted">No ' + esc(hood.short) + ' pick matches that filter — showing the closest options in ' + esc(hood.short) + ' instead.</p>';
        list = sortShops(SHOPS.filter(function (s) { return s.hood === hoodId && p.cats.indexOf(s.cat) > -1; }), 'recommended');
      }
      if (!list.length) {
        var qn = ['Head spa in ' + hood.short, 'Gel nails in ' + hood.short, '3 hours in Seongsu?'];
        return { html: '<p>I don’t have a pick for that in <strong>' + esc(hood.short) + '</strong> yet. Try another treatment or neighbourhood:</p>' + followupsHtml(qn), quick: qn };
      }
      var take = p.cats.length > 1 ? 3 : 2;
      var top = list.slice(0, take);
      remember(top[0], party, hoodId);
      var catNames = p.cats.map(function (c) { return CAT[c] ? CAT[c].short : c; }).join(' or ');
      var qual = [];
      if (!fellBack) {
        if (p.english) qual.push('English-friendly');
        if (p.online) qual.push('online-bookable');
        if (p.dmOnly) qual.push('DM-only');
      }
      var lead = qual.length
        ? 'Here are the ' + qual.join(', ') + ' picks for <strong>' + esc(catNames) + '</strong> in <strong>' + esc(hood.short) + '</strong>:'
        : (top.length === 1 ? 'The pick' : 'The picks') + ' for <strong>' + esc(catNames) + '</strong> in <strong>' + esc(hood.short) + '</strong>:';
      var html2 = note + '<p>' + lead + '</p><div class="chat-picks">' + top.map(chatCardHtml).join('') + '</div>' + dmBlockHtml(top[0], party);
      var rest = ORDER.filter(function (c) { return p.cats.indexOf(c) < 0 && CAT[c] && c !== 'oliveyoung'; }).slice(0, 3).map(function (c) { return CAT[c].short + ' in ' + hood.short; });
      var q2 = ['Full day in ' + hood.short].concat(rest).slice(0, 4);
      return { html: html2 + followupsHtml(q2), quick: q2 };
    }

    /* 3) hood only */
    if (p.hood) {
      var hs = sortShops(SHOPS.filter(function (s) { return s.hood === hoodId; }), 'popular').slice(0, 3);
      remember(hs[0], party, hoodId);
      var seq = ORDER.filter(function (c) { return CAT[c] && CAT[c].booking !== false; }).map(function (c) { return CAT[c].short; });
      seq.splice(3, 0, 'Olive Young');
      var html3 = '<p>In <strong>' + esc(hood.short) + '</strong> the day runs <strong>' + esc(seq.join(' → ')) + '</strong>. Three picks to start with:</p>' +
        '<div class="chat-picks">' + hs.map(chatCardHtml).join('') + '</div>' + (hs[0] ? dmBlockHtml(hs[0], party) : '');
      var q3 = ['Full day in ' + hood.short, 'Personal colour in ' + hood.short, 'Head spa in ' + hood.short, 'Gel nails in ' + hood.short];
      return { html: html3 + followupsHtml(q3), quick: q3 };
    }

    /* 4) party only */
    if (p.party) {
      chat.party = p.party;
      var q4 = ['3 hours in Seongsu?', 'Head spa in Hongdae', 'Write Korean DM for ' + p.party];
      return { html: '<p>Got it — <strong>' + p.party + (p.party === 1 ? ' person' : ' people') + '</strong>. Which neighbourhood are you staying in: Seongsu, Hongdae, Myeongdong or Gangnam? Or tap one below.</p>' + followupsHtml(q4), quick: q4 };
    }

    /* 5) greeting / help */
    var q5 = BASE_QUICK.slice();
    return { html: '<p>I’m Haetae — the blue tiger from the crosswalk. Tell me an <strong>area</strong> (Seongsu, Hongdae, Myeongdong, Gangnam), a <strong>treatment</strong>, how many <strong>hours</strong> you have, or who’s coming — and I’ll pick the salons and write the Korean DM.</p>' + followupsHtml(q5), quick: q5 };
  }

  function haetaeRespond(raw) {
    var p = parseQuery(raw);
    track('haetae_prompt', { kind: intentKind(p) });
    if (p.wantsDm) return answerDm(p);
    return answerPicks(p);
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
    img.className = 'msg-bot-avatar'; img.src = 'assets/haetae-avatar.webp'; img.width = 26; img.height = 26; img.alt = '';
    var body = document.createElement('div');
    body.className = 'msg-bot-body';
    body.innerHTML = html;
    wrap.appendChild(img); wrap.appendChild(body);
    haetaeLog.appendChild(wrap);
    scrollLog();
  }
  function renderQuick(list) {
    if (!haetaeQuick) return;
    var items = (list && list.length) ? list : [];
    haetaeQuick.hidden = !items.length;
    haetaeQuick.innerHTML = items.map(function (q) {
      return '<button class="qchip" type="button" data-ask="' + esc(q) + '">' + esc(q) + '</button>';
    }).join('');
  }
  function askHaetae(text) {
    var q = String(text || '').trim();
    if (!q) return;
    if (!chat.started) startChat();
    appendUser(q);
    haetaeInput.value = '';
    haetaeSend.disabled = true;
    renderQuick([]);
    var res = haetaeRespond(q);
    appendBot(res.html);
    renderQuick(res.quick && res.quick.length ? res.quick : BASE_QUICK);
  }
  function startChat() {
    chat.started = true;
    appendBot('<p>Hi, I’m <strong>Haetae</strong> — the blue tiger from the crosswalk. Tell me your <strong>neighbourhood</strong>, how much <strong>time</strong> you have, or who’s coming, and I’ll pick the salons and write the Korean DM.</p>');
    renderQuick(BASE_QUICK);
  }
  function openHaetae() {
    lastFocus = document.activeElement;
    if (!chat.started) startChat();
    haetaeBackdrop.hidden = false;
    syncSheetScroll();
    scrollLog();
    track('haetae_open', {});
    setTimeout(function () { try { haetaeInput.focus({ preventScroll: true }); } catch (e) {} }, 60);
  }
  function closeHaetae() {
    if (!haetaeBackdrop || haetaeBackdrop.hidden) return;
    haetaeBackdrop.hidden = true;
    syncSheetScroll();
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }

  /* ── clipboard actions ───────────────────────────────────────────────── */
  function copyDm(shop, party, src) {
    var text = dmFor(shop, party || 1);
    copy(text, 'Korean DM copied — replace [이름] with your name');
    track('dm_copy', { name: shop.name, hood: shop.hood, cat: shop.cat, kind: src || 'card' });
  }

  /* ── events ──────────────────────────────────────────────────────────── */
  function bindEvents() {
    // hood cards (radiogroup)
    hoodGrid.addEventListener('click', function (e) {
      var b = e.target.closest('[data-hood]');
      if (!b || !hoodGrid.contains(b)) return;
      setHood(b.getAttribute('data-hood'), true);
    });
    hoodGrid.addEventListener('keydown', function (e) {
      if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].indexOf(e.key) < 0) return;
      var cards = $$('.hood-card', hoodGrid);
      var i = cards.indexOf(document.activeElement);
      if (i < 0) return;
      e.preventDefault();
      var step = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : -1;
      var next = cards[(i + step + cards.length) % cards.length];
      next.focus(); next.click();
    });

    // view tabs
    [tabTimeline, tabExplore].forEach(function (tab) {
      tab.addEventListener('click', function () { setView(tab.getAttribute('data-view'), true); });
    });
    tabTimeline.parentNode.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      var next = state.view === 'timeline' ? tabExplore : tabTimeline;
      setView(next.getAttribute('data-view'), true);
      next.focus();
    });

    // filter chips
    filterChips.addEventListener('click', function (e) {
      var c = e.target.closest('.chip');
      if (!c) return;
      state.filter = c.getAttribute('data-filter');
      save(); renderExplore();
    });
    // area chips
    areaRow.addEventListener('click', function (e) {
      var c = e.target.closest('[data-area]');
      if (!c) return;
      setHood(c.getAttribute('data-area'), true);
    });
    // sort
    sortSelect.addEventListener('change', function () { state.sort = sortSelect.value; save(); renderExplore(); });

    // search
    var searchTimer = null, lastTracked = '';
    searchInput.addEventListener('input', function () {
      state.query = searchInput.value;
      if (searchClear) searchClear.hidden = !state.query;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {
        renderExplore();
        var q = state.query.trim().toLowerCase();
        if (q.length >= 2 && q !== lastTracked) { lastTracked = q; track('search_used', { kind: state.filter }); }
      }, 140);
    });
    searchInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); searchInput.blur(); } });
    searchClear.addEventListener('click', function () { state.query = ''; searchInput.value = ''; searchClear.hidden = true; renderExplore(); searchInput.focus(); });
    emptyReset.addEventListener('click', function () {
      var r = emptyReset.getAttribute('data-reset');
      if (r === 'timeline') { state.query = ''; state.filter = 'all'; setView('timeline', true); window.scrollTo(0, 0); }
      else if (r === 'all') { setHood('all', true); }
      else { state.query = ''; state.filter = 'all'; state.hood = 'all'; save(); syncUrl(); refresh(); }
    });

    // delegated card actions (whole document: timeline, explore, chat)
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-action]') : null;
      if (!t) return;
      var action = t.getAttribute('data-action');
      var shop = t.getAttribute('data-shop') ? SHOP[t.getAttribute('data-shop')] : null;
      if (action === 'dm' && shop) {
        e.preventDefault();
        var inChat = !!t.closest('#haetae-log');
        var party = parseInt(t.getAttribute('data-party') || '', 10);
        if (!Number.isFinite(party)) party = inChat ? (chat.party || 1) : 1;
        var src = t.getAttribute('data-src') || (inChat ? 'haetae' : 'card');
        copyDm(shop, party, src);
        return;
      }
      if (action === 'change-salon') {
        e.preventDefault();
        openPicker(t.getAttribute('data-cat'));
        return;
      }
      if (action === 'add-timeline' && shop) {
        e.preventDefault();
        addToTimeline(shop);
        return;
      }
      if (action === 'goto-timeline' && shop) {
        e.preventDefault();
        gotoStop(shop);
        return;
      }
      if (shop && (action === 'book' || action === 'ig' || action === 'map')) {
        track('shop_click', { name: shop.name, hood: shop.hood, cat: shop.cat, kind: action });
        if (action === 'map') { state.taxiKey = shop.id; save(); }
        return;
      }
      if (action === 'oymap') { track('shop_click', { kind: 'map_oy', hood: state.hood }); return; }
    });

    // taxi
    taxiOpenBtn.addEventListener('click', openTaxi);
    taxiBackdrop.addEventListener('click', function (e) {
      if (e.target === taxiBackdrop || e.target.closest('#taxi-close')) { closeTaxi(); return; }
      var st = e.target.closest('[data-tshop]');
      if (st) {
        state.taxiKey = st.getAttribute('data-tshop');
        save(); renderTaxi();
        var shop = SHOP[state.taxiKey];
        if (shop) track('driver_card_opened', { name: shop.name, hood: shop.hood });
      }
    });

    // change salon sheet
    pickList.addEventListener('click', function (e) {
      var row = e.target.closest('[data-pick]');
      if (row) pickSalon(row.getAttribute('data-pick'));
    });
    pickBackdrop.addEventListener('click', function (e) {
      if (e.target === pickBackdrop || e.target.closest('#pick-close')) closePicker();
    });

    // haetae
    haetaeFab.addEventListener('click', openHaetae);
    haetaeBackdrop.addEventListener('click', function (e) {
      if (e.target === haetaeBackdrop || e.target.closest('#haetae-close')) { closeHaetae(); return; }
      var a = e.target.closest('[data-ask]');
      if (a) askHaetae(a.getAttribute('data-ask'));
    });
    haetaeForm.addEventListener('submit', function (e) {
      e.preventDefault();
      askHaetae(haetaeInput.value);
    });
    haetaeInput.addEventListener('input', function () { haetaeSend.disabled = !haetaeInput.value.trim(); });
    haetaeSend.disabled = true;

    // escape + backdrop
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (!pickBackdrop.hidden) closePicker();
      if (!taxiBackdrop.hidden) closeTaxi();
      if (!haetaeBackdrop.hidden) closeHaetae();
    });

    // simple focus trap inside open sheets
    [taxiBackdrop, haetaeBackdrop, pickBackdrop].forEach(function (backdrop) {
      backdrop.addEventListener('keydown', function (e) {
        if (e.key !== 'Tab') return;
        var f = $$('a[href], button:not([disabled]), input:not([disabled]), select, [tabindex]:not([tabindex="-1"])', backdrop).filter(function (el) { return el.offsetParent !== null || el === document.activeElement; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      });
    });
  }

  /* ── initial state ───────────────────────────────────────────────────── */
  function readInitialState() {
    var saved = load();
    Object.keys(DEFAULTS).forEach(function (k) {
      if (saved[k] != null && typeof saved[k] === typeof DEFAULTS[k]) state[k] = saved[k];
    });
    if (!state.picks || typeof state.picks !== 'object') state.picks = {};
    // older preview builds kept a 2-way "swaps" flag — turn it into a real picked salon
    if (saved.swaps && typeof saved.swaps === 'object') {
      Object.keys(saved.swaps).forEach(function (k) {
        if (saved.swaps[k] !== 1 || state.picks[k]) return;
        var parts = k.split(':');
        var list = listForSlot(parts[0], parts[1]);
        if (list.length > 1) state.picks[k] = list[1].id;
      });
    }
    if (!HOOD[state.hood] && state.hood !== 'all') state.hood = 'seongsu';
    if (!HOOD[state.lastHood]) state.lastHood = state.hood !== 'all' ? state.hood : 'seongsu';
    if (state.view !== 'timeline' && state.view !== 'explore') state.view = 'timeline';
    if (['all', 'online', 'dm', 'en'].indexOf(state.filter) < 0) state.filter = 'all';
    if (['recommended', 'popular', 'online', 'dm', 'az'].indexOf(state.sort) < 0) state.sort = 'recommended';
    if (state.hood === 'all' && state.view === 'timeline') state.view = 'explore';
    state.query = '';

    var params = new URLSearchParams(location.search);
    var h = params.get('hood');
    var v = params.get('view');
    if (v === 'explore' || v === 'timeline') state.view = v;
    if (h && (HOOD[h] || h === 'all')) { state.hood = h; if (HOOD[h]) state.lastHood = h; }
    if (state.hood === 'all' && state.view === 'timeline') state.view = 'explore';
    var q = params.get('q');
    if (q) { state.query = q.slice(0, 80); state.view = 'explore'; }
  }

  function setupSlimbar() {
    var bar = $('#slimbar'), hero = $('.hero');
    if (!bar || !hero || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      var en = entries[0];
      var past = !en.isIntersecting && en.boundingClientRect.top < 0;
      bar.classList.toggle('is-visible', past);
    }, { threshold: 0 });
    io.observe(hero);
  }

  function boot() {
    bindEvents();
    setupSlimbar();
    loadCatalog().then(function (cat) {
      setupIndex(cat);
      readInitialState();
      refresh();
      track('page_view', { ref: refHost(), path: location.pathname });
      window.__GDS_READY__ = true;
      window.__GDS_CATALOG_SOURCE__ = cat.source;
    });
  }
  function refHost() {
    try { return document.referrer ? new URL(document.referrer).hostname.slice(0, 60) : null; } catch (e) { return null; }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
