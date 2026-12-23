/* ════════════════════════════════════════════════════════════════════════
   Glow Day Seoul — app
   Vanilla JS, no build step, no network dependency.
   ════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var D = window.GDS;
  var RATE = D.RATE;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var ORDER = ['color', 'headspa', 'nails', 'oliveyoung', 'makeup', 'photo'];
  var PACES = {
    slow:     { label: 'Slow & pretty',  start: 10 * 60 + 30, buffer: 30, brk: 60, line: 'Nothing before eleven, long gaps, one long lunch.' },
    balanced: { label: 'Balanced',       start: 9 * 60 + 30,  buffer: 20, brk: 45, line: 'The classic: a morning start, a real lunch, done before dinner.' },
    packed:   { label: 'Packed glow-up', start: 9 * 60,       buffer: 10, brk: 30, line: 'Everything in one run, with just enough time to move.' }
  };
  // Levels, not amounts: the caps below only steer which rooms get picked.
  // No price is ever rendered — each salon quotes its own in the booking DM.
  var BUDGETS = {
    u100: { label: 'Casual',   max: 100,  line: 'One or two stops, chosen carefully.' },
    b200: { label: 'Standard', max: 200,  line: 'Two or three stops, nothing skipped.' },
    b350: { label: 'Premium',  max: 350,  line: 'Four or five stops, a premium room or two.' },
    plus: { label: 'Luxury',   max: null, line: 'The full day, premium picks, no compromise.' }
  };
  var COMFORT = {
    none:        { label: 'No Korean at all', pill: 'Zero Korean', phrase: 'Built for zero Korean' },
    little:      { label: 'A little Korean', pill: 'A little Korean', phrase: 'Built for a little Korean' },
    comfortable: { label: 'Comfortable in Korean', pill: 'Korean OK', phrase: 'Built for comfortable Korean' }
  };
  // mid only: a constant used to weigh combinations, never shown.
  var LUNCH = { mid: 25000, label: 'Lunch & café break', dur: 'break' };
  var OY = { mid: 55000 };

  /* ── state ───────────────────────────────────────────────────────────── */
  var KEY = 'gds.v1';
  var DEFAULTS = {
    step: 1, hood: null, services: [], budget: null, pace: null, comfort: null,
    unlocked: false, email: null, checks: {}, dm: null, completed: false
  };
  var state = Object.assign({}, DEFAULTS, load());
  state.services = Array.isArray(state.services) ? state.services : [];
  state.checks = state.checks || {};

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; }
    catch (e) { return {}; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  /* ── tracking (never blocks the UI) ──────────────────────────────────── */
  var utm = (function () {
    var q = new URLSearchParams(location.search);
    var found = {
      source: q.get('utm_source') || '',
      medium: q.get('utm_medium') || '',
      campaign: q.get('utm_campaign') || '',
      content: q.get('utm_content') || ''
    };
    try {
      if (found.source || found.medium || found.campaign) sessionStorage.setItem('gds.utm', JSON.stringify(found));
      else found = JSON.parse(sessionStorage.getItem('gds.utm') || 'null') || found;
    } catch (e) {}
    return found;
  })();

  // Funnel events: page_view → quiz_start → plan_built → kit_unlocked →
  // dm_copied / salon_link_clicked / map_clicked / driver_card_opened / share_link_copied.
  // They go to window.dataLayer, a local ring buffer, and (on the live site)
  // to /api/track with sendBeacon. No cookies and no personal data.
  function track(name, data) {
    var payload = { event: name, ts: new Date().toISOString(), utm: utm };
    if (utm.source) payload.utm_source = utm.source;
    if (utm.medium) payload.utm_medium = utm.medium;
    if (utm.campaign) payload.utm_campaign = utm.campaign;
    if (data) Object.keys(data).forEach(function (k) { if (data[k] != null) payload[k] = data[k]; });
    // automated browsers (our own live preflight) are flagged and not counted server-side
    if (navigator.webdriver) payload.qa = true;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(payload);
    try {
      var q = JSON.parse(localStorage.getItem('gds.events') || '[]');
      q.push(payload);
      localStorage.setItem('gds.events', JSON.stringify(q.slice(-120)));
    } catch (e) {}
    var endpoint = document.documentElement.getAttribute('data-analytics-endpoint');
    // local file previews (file://) have no /api/track to reach
    if (endpoint && /^https?:$/.test(location.protocol)) {
      try {
        var body = JSON.stringify(payload);
        if (navigator.sendBeacon) {
          navigator.sendBeacon(endpoint, new Blob([body], { type: 'application/json' }));
        } else if (window.fetch) {
          window.fetch(endpoint, { method: 'POST', body: body, headers: { 'Content-Type': 'application/json' }, keepalive: true });
        }
      } catch (e) {}
    }
  }

  // One-line "Open Instagram / Book" actions shown right beside the DM copy button.
  // "Open Instagram" is Instagram's own click-to-DM link (ig.me/m/<handle>), so the
  // visitor lands in the chat with the Korean message already copied.
  function bookActionsHtml(v) {
    if (!v) return '';
    var idx = D.venues.indexOf(v);
    var out = '';
    if (v.ig) {
      out += '<a class="stop-book" href="https://ig.me/m/' + encodeURIComponent(v.ig) + '" target="_blank" rel="noopener" data-track="salon_link_clicked" data-kind="instagram_dm" data-venue="' + idx + '">Open Instagram</a>';
    }
    if (v.bookingUrl) {
      out += '<a class="stop-book stop-book--book" href="' + esc(v.bookingUrl) + '" target="_blank" rel="noopener" data-track="salon_link_clicked" data-kind="booking" data-venue="' + idx + '">Book</a>';
    }
    return out;
  }

  // Delegated click tracking for map / Instagram / booking links. The venue index on
  // the link gives the name, hood and category the server counts in its breakdowns.
  function trackLinkClick(el) {
    var ev = el.getAttribute('data-track');
    if (!ev) return;
    var out = {};
    var v = D.venues[+el.getAttribute('data-venue')];
    if (v) { out.name = v.name; out.hood = v.hood; out.cat = v.cat; }
    var kind = el.getAttribute('data-kind');
    if (kind) out.kind = kind;
    track(ev, out);
  }

  /* ── format helpers ──────────────────────────────────────────────────── */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function hhmm(min) {
    var h = Math.floor(min / 60), m = min % 60;
    return h + ':' + (m < 10 ? '0' + m : m);
  }
  function hhmmInput(min) {
    var h = Math.floor(min / 60), m = min % 60;
    return (h < 10 ? '0' + h : h) + ':' + (m < 10 ? '0' + m : m);
  }
  function priceRange(v) {
    if (!v || !v.price) return null;
    return { low: v.price[0], high: v.price[1] == null ? v.price[0] : v.price[1], from: v.price[1] == null };
  }
  // Renders nothing on purpose: the app never shows a salon's price.
  // The only promise on screen is "Price in DM", and the DM asks for it.
  function catOf(id) { for (var i = 0; i < D.categories.length; i++) if (D.categories[i].id === id) return D.categories[i]; return null; }
  function hoodOf(id) { for (var i = 0; i < D.neighborhoods.length; i++) if (D.neighborhoods[i].id === id) return D.neighborhoods[i]; return null; }
  function venuesOf(hood, cat) { return D.venues.filter(function (v) { return v.hood === hood && v.cat === cat; }); }
  function mapsUrl(v) {
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(v.ko + ' ' + hoodOf(v.hood).short + ' ' + D.mapsSuffix);
  }
  // Naver Map is the one that actually walks you there in Seoul; Google Maps
  // stays for pins and for desktops, so both sit on the card.
  function naverUrl(v) {
    var hood = hoodOf(v.hood);
    return 'https://map.naver.com/p/search/' + encodeURIComponent(v.ko + ' ' + (hood ? hood.ko : ''));
  }

  /* ── the day as a link ───────────────────────────────────────────────── */
  // A shared link wins over this device's saved answers: whoever opens it
  // should see the day that was sent, not the last day this browser built.
  function planQuery() {
    var q = new URLSearchParams(location.search);
    q.set('hood', state.hood || '');
    q.set('services', state.services.join(','));
    q.set('budget', state.budget || '');
    q.set('pace', state.pace || '');
    q.set('comfort', state.comfort || '');
    return q;
  }
  // commas stay readable in the shared link: ?services=color,nails,makeup
  function planQueryString() {
    return planQuery().toString().replace(/%2C/gi, ',');
  }
  function planUrl() {
    var base = location.origin && location.origin !== 'null'
      ? location.origin + location.pathname
      : location.href.split('?')[0].split('#')[0];
    return base + '?' + planQueryString();
  }
  function rememberUrl() {
    if (!state.completed) return;
    try { history.replaceState(null, '', '?' + planQueryString()); } catch (e) {}
  }
  function fromUrl() {
    var q = new URLSearchParams(location.search);
    if (!q.has('hood') || !q.has('services')) return false;
    var hood = q.get('hood') || '';
    if (!hoodOf(hood)) return false;
    var picked = (q.get('services') || '').split(',');
    var svcs = ORDER.filter(function (c) { return picked.indexOf(c) > -1; });
    if (svcs.length < 2 || svcs.length > 5) return false;
    state.hood = hood;
    state.services = svcs;
    state.budget = BUDGETS[q.get('budget')] ? q.get('budget') : 'b200';
    state.pace = PACES[q.get('pace')] ? q.get('pace') : 'balanced';
    state.comfort = COMFORT[q.get('comfort')] ? q.get('comfort') : 'none';
    state.completed = true;
    state.step = 4;
    save();
    return true;
  }

  /* ── quiz ────────────────────────────────────────────────────────────── */
  var quizStage = $('#quiz-stage');
  var quizStep = $('#quiz-step');
  var quizDots = $('#quiz-dots');
  var quizBack = $('#quiz-back');
  var quizBar = $('#quiz-bar');
  var quizBarCount = $('#quiz-bar-count');
  var quizContinue = $('#quiz-continue');
  var ROMAN = ['i.', 'ii.', 'iii.', 'iv.'];

  var quizInView = true;
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      quizInView = entries[0].isIntersecting;
      syncBarMode();
    }, { threshold: 0.04 });
    io.observe($('#quiz-card'));
  }
  function syncBarMode() {
    document.body.classList.toggle('quiz-bar-fixed', quizInView && state.step === 2);
  }

  function renderDots() {
    var html = '';
    for (var i = 1; i <= 4; i++) {
      var cls = i < state.step ? 'is-done' : (i === state.step ? 'is-now' : '');
      html += '<i class="' + cls + '"></i>';
    }
    quizDots.innerHTML = html;
    quizStep.textContent = 'Step ' + state.step + ' of 4';
    quizBack.hidden = state.step === 1;
  }

  function renderQuiz() {
    renderDots();
    quizBar.hidden = state.step !== 2;
    syncBarMode();
    var html = '';

    if (state.step === 1) {
      html += '<h3 class="quiz-q">Where in Seoul?</h3>';
      html += '<p class="quiz-sub">Everything in your day stays inside one neighbourhood.</p>';
      html += '<div class="opt-grid opt-grid--hoods">';
      D.neighborhoods.forEach(function (h, i) {
        var sel = state.hood === h.id;
        html += '<button type="button" class="opt' + (sel ? ' is-selected' : '') + '" data-hood="' + h.id + '" aria-pressed="' + sel + '">' +
          '<span class="opt-num">' + ROMAN[i] + '</span>' +
          '<span class="opt-title">' + esc(h.short) + '</span>' +
          '<span class="opt-desc">' + esc(h.desc) + '</span>' +
          '</button>';
      });
      html += '</div>';
    }

    if (state.step === 2) {
      html += '<h3 class="quiz-q">What do you want to do?</h3>';
      html += '<p class="quiz-sub">Choose two to five. We put them in an order that actually works.</p>';
      html += '<div class="opt-grid opt-grid--3">';
      D.categories.forEach(function (c) {
        var sel = state.services.indexOf(c.id) > -1;
        html += '<button type="button" class="opt' + (sel ? ' is-selected' : '') + '" data-service="' + c.id + '" aria-pressed="' + sel + '" role="checkbox">' +
          '<span class="opt-desc">' + esc(c.quizDesc) + '</span>' +
          '<span class="opt-title">' + esc(c.name) + '</span>' +
          '<span class="opt-check" aria-hidden="true">✓</span>' +
          '</button>';
      });
      html += '</div>';
      updateBar();
    }

    if (state.step === 3) {
      html += '<h3 class="quiz-q">What kind of day?</h3>';
      html += '<p class="quiz-sub">The level decides which rooms we pick. Prices come from each salon.</p>';
      html += '<div class="opt-grid">';
      var budgets = ['u100', 'b200', 'b350', 'plus'].map(function (k) {
        return [k, BUDGETS[k].label, BUDGETS[k].line];
      });
      budgets.forEach(function (b, i) {
        var sel = state.budget === b[0];
        html += '<button type="button" class="opt' + (sel ? ' is-selected' : '') + '" data-budget="' + b[0] + '" aria-pressed="' + sel + '">' +
          '<span class="opt-num">' + ROMAN[i] + '</span>' +
          '<span class="opt-title">' + esc(b[1]) + '</span>' +
          '<span class="opt-desc">' + esc(b[2]) + '</span>' +
          '</button>';
      });
      html += '</div>';
    }

    if (state.step === 4) {
      html += '<h3 class="quiz-q">How fast, and how much Korean?</h3>';
      html += '<p class="quiz-sub">Pace sets the start time. Korean changes how the DMs read.</p>';

      html += '<div class="quiz-group"><span class="quiz-group-label">Pace</span><div class="seg">';
      [['slow', 'Slow & pretty', 'Late start, long gaps'],
       ['balanced', 'Balanced', 'Morning start, real lunch'],
       ['packed', 'Packed glow-up', 'Everything, tight']].forEach(function (p) {
        var sel = state.pace === p[0];
        html += '<button type="button" class="opt' + (sel ? ' is-selected' : '') + '" data-pace="' + p[0] + '" aria-pressed="' + sel + '">' +
          '<span class="opt-title">' + p[1] + '</span><span class="opt-desc">' + p[2] + '</span></button>';
      });
      html += '</div></div>';

      html += '<div class="quiz-group"><span class="quiz-group-label">Korean comfort</span><div class="seg">';
      [['none', 'No Korean at all', 'English replies, please'],
       ['little', 'A little Korean', 'Slow, simple replies'],
       ['comfortable', 'Comfortable in Korean', 'No translation needed']].forEach(function (p) {
        var sel = state.comfort === p[0];
        html += '<button type="button" class="opt' + (sel ? ' is-selected' : '') + '" data-comfort="' + p[0] + '" aria-pressed="' + sel + '">' +
          '<span class="opt-title">' + p[1] + '</span><span class="opt-desc">' + p[2] + '</span></button>';
      });
      html += '</div></div>';

      var ready = state.pace && state.comfort;
      html += '<div class="quiz-submit"><button type="button" class="btn btn-dark" id="quiz-build"' + (ready ? '' : ' disabled') + '>Build my Glow Day →</button></div>';
    }

    quizStage.innerHTML = html;
  }

  function updateBar() {
    var n = state.services.length;
    quizBarCount.textContent = n === 0 ? 'Pick at least two' : n + ' selected · up to 5';
    quizContinue.disabled = n < 2;
  }

  function goStep(n) {
    state.step = n;
    save();
    renderQuiz();
    if (n === 1) $('#quiz').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  quizStage.addEventListener('click', function (e) {
    var btn = e.target.closest('button');
    if (!btn) return;
    var hood = btn.getAttribute('data-hood');
    var svc = btn.getAttribute('data-service');
    var bud = btn.getAttribute('data-budget');
    var pace = btn.getAttribute('data-pace');
    var comfort = btn.getAttribute('data-comfort');

    if (hood) {
      state.hood = hood; state.step = 2; save(); track('quiz_start', { hood: hood });
      renderQuiz();
      return;
    }
    if (svc) {
      var i = state.services.indexOf(svc);
      if (i > -1) state.services.splice(i, 1);
      else if (state.services.length < 5) state.services.push(svc);
      else { toast('Five is the maximum — remove one to add another.'); return; }
      save(); renderQuiz();
      return;
    }
    if (bud) {
      state.budget = bud; state.step = 4; save(); track('quiz_step', { step: 3, budget: bud });
      renderQuiz();
      return;
    }
    if (pace) {
      state.pace = pace; save();
      if (state.comfort) track('quiz_step', { step: 4 });
      renderQuiz(); return;
    }
    if (comfort) {
      state.comfort = comfort; save();
      if (state.pace) track('quiz_step', { step: 4 });
      renderQuiz(); return;
    }
    if (btn.id === 'quiz-build') build();
  });

  quizContinue.addEventListener('click', function () {
    if (state.services.length < 2) return;
    track('quiz_step', { step: 2, services: state.services.slice() });
    state.step = 3; save(); renderQuiz();
  });

  quizBack.addEventListener('click', function () {
    if (state.step > 1) goStep(state.step - 1);
  });

  /* ── plan engine ─────────────────────────────────────────────────────── */
  function computePlan() {
    var hood = hoodOf(state.hood);
    var pace = PACES[state.pace] || PACES.balanced;
    var budget = BUDGETS[state.budget] || BUDGETS.b200;
    var cats = ORDER.filter(function (c) { return state.services.indexOf(c) > -1; });
    var booking = cats.filter(function (c) { return c !== 'oliveyoung'; });
    var hasLunch = cats.length >= 3;

    // choose one venue per booking category, best fit inside the budget
    var lists = booking.map(function (cat) {
      var priced = venuesOf(state.hood, cat).filter(function (v) { return !!v.price; });
      return priced.length ? priced : venuesOf(state.hood, cat);
    });
    var combos = [[]];
    lists.forEach(function (list) {
      var next = [];
      combos.forEach(function (cmb) { list.forEach(function (v) { next.push(cmb.concat([v])); }); });
      combos = next;
    });

    var fixedMid = (hasLunch ? LUNCH.mid : 0) + (cats.indexOf('oliveyoung') > -1 ? OY.mid : 0);
    function midOf(cmb) {
      return cmb.reduce(function (s, v) { var p = priceRange(v); return s + (p ? (p.low + p.high) / 2 : 0); }, fixedMid);
    }
    var chosen;
    if (budget.max) {
      var capKrw = budget.max * RATE;
      var under = combos.filter(function (cmb) { return midOf(cmb) <= capKrw; });
      if (under.length) {
        chosen = under.reduce(function (a, b) { return midOf(b) > midOf(a) ? b : a; });
      } else {
        chosen = combos.reduce(function (a, b) { return midOf(b) < midOf(a) ? b : a; });
      }
    } else {
      chosen = combos.reduce(function (a, b) { return midOf(b) > midOf(a) ? b : a; });
    }

    // sequence
    var seq = [];
    ['color', 'headspa', 'nails'].forEach(function (c) { if (cats.indexOf(c) > -1) seq.push({ type: 'service', cat: c }); });
    if (hasLunch) seq.push({ type: 'break' });
    ['oliveyoung', 'makeup', 'photo'].forEach(function (c) { if (cats.indexOf(c) > -1) seq.push({ type: 'service', cat: c }); });

    var cursor = pace.start;
    var stops = [];
    seq.forEach(function (item, idx) {
      var isBreak = item.type === 'break';
      var cat = isBreak ? null : catOf(item.cat);
      var dur = isBreak ? pace.brk : cat.duration;
      var venue = isBreak ? null : chosen.filter(function (v) { return v.cat === item.cat && v.hood === state.hood; })[0] || null;
      if (!isBreak && !venue) venue = venuesOf(state.hood, item.cat)[0] || null;
      var stop = {
        type: isBreak ? 'break' : 'service',
        cat: isBreak ? null : cat,
        title: isBreak ? LUNCH.label : cat.name,
        why: isBreak ? pace.line : cat.why,
        tip: isBreak ? 'Sit down properly. The afternoon is the long half.' : cat.tip,
        dur: dur,
        start: cursor,
        end: cursor + dur,
        venue: venue,
        venues: isBreak ? [] : venuesOf(state.hood, item.cat)
      };
      cursor = stop.end;
      if (idx < seq.length - 1) cursor += pace.buffer;
      stops.push(stop);
    });

    // no totals are shown; the cap only decides how the choice is worded
    var cap = budget.max;
    var fits = !cap || midOf(chosen) <= cap * RATE;
    var check;
    if (!cap) {
      check = 'No limit: the top room in each neighbourhood. The quote in your DM is the real number.';
    } else if (fits) {
      check = 'Rooms picked for a ' + budget.label + ' day. Course length and add-ons move the price, so the quote in your DM is the real number.';
    } else {
      check = 'The closest rooms to a ' + budget.label + ' day — the shorter course keeps it there. The quote in your DM is the real number.';
    }

    var strip = stops.filter(function (s) { return s.type === 'service'; });

    return {
      hood: hood, pace: pace, budget: budget, cats: cats, stops: stops,
      startMin: stops.length ? stops[0].start : pace.start,
      endMin: stops.length ? stops[stops.length - 1].end : pace.start,
      fits: fits, check: check,
      bookingStops: strip.length,
      serviceStops: strip
    };
  }

  /* ── plan render ─────────────────────────────────────────────────────── */
  var lastPlan = null;
  var plan = null;

  function build() {
    if (state.services.length < 2 || !state.hood || !state.budget || !state.pace || !state.comfort) {
      toast('One answer is still missing.');
      return;
    }
    state.completed = true;
    save();
    plan = computePlan();
    lastPlan = plan;
    renderPlan();
    rememberUrl();
    var sec = $('#plan');
    sec.hidden = false;
    track('plan_built', {
      hood: state.hood, services: state.services.slice(), budget: state.budget,
      pace: state.pace, comfort: state.comfort, stops: plan.bookingStops
    });
    sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function venueCardHtml(v, showKorean) {
    var card = showKorean ? D.cards.filter(function (c) { return c.cat === v.cat; })[0] : null;
    var idx = D.venues.indexOf(v);
    var links = '<span class="venue-meta">' + esc(v.station) + '</span>' +
      '<a class="venue-link" href="' + mapsUrl(v) + '" target="_blank" rel="noopener" data-track="map_clicked" data-kind="google" data-venue="' + idx + '">Maps</a>' +
      '<a class="venue-link" href="' + naverUrl(v) + '" target="_blank" rel="noopener" data-track="map_clicked" data-kind="naver" data-venue="' + idx + '">Naver Map</a>';
    if (v.ig) {
      links += '<a class="venue-link" href="https://www.instagram.com/' + encodeURIComponent(v.ig) + '/" target="_blank" rel="noopener" data-track="salon_link_clicked" data-kind="instagram" data-venue="' + idx + '">@' + esc(v.ig) + '</a>';
    } else {
      links += '<span class="venue-tag">Instagram unconfirmed</span>';
    }
    if (v.bookingUrl) {
      links += '<a class="venue-link" href="' + esc(v.bookingUrl) + '" target="_blank" rel="noopener" data-track="salon_link_clicked" data-kind="booking" data-venue="' + idx + '">Book</a>';
    }
    links += '<button type="button" class="venue-link--btn" data-driver="' + idx + '">Show driver</button>';
    return '<div class="venue">' +
      '<div class="venue-top"><p class="venue-name">' + esc(v.name) + '</p>' +
      (card ? '<button type="button" class="venue-card-btn" data-card="' + card.id + '">Show in Korean</button>' : '') +
      '</div>' +
      '<div class="venue-links">' + links + '</div>' +
      '</div>';
  }

  function stopHtml(stop, idx, previewCats) {
    var locked = !state.unlocked && previewCats && previewCats.indexOf(stop.cat && stop.cat.id) === -1 && stop.type === 'service';
    var priceLabel = stop.type === 'break'
      ? 'Own expense'
      : (stop.cat && stop.cat.id === 'oliveyoung' ? 'Own purchase' : 'Price in DM');

    var body = '<p class="stop-why">' + esc(stop.why) + '</p>';
    if (stop.type !== 'break') body += '<p class="stop-tip"><b>Tip</b>' + esc(stop.tip) + '</p>';

    if (stop.type === 'service' && stop.venues.length) {
      if (locked) {
        body += '<div class="stop-locked"><span class="lock-pill">Locked</span>' +
          '<span><b>' + stop.venues.length + ' salons</b> · in the full kit</span>' +
          '<a class="lock-cta" href="#unlock-email">Unlock ↑</a></div>';
      } else {
        body += '<div class="stop-venues">' + stop.venues.slice(0, 2).map(function (v) { return venueCardHtml(v, true); }).join('') + '</div>';
        if (state.unlocked) {
          var pick = stop.venue || stop.venues[0];
          body += '<div class="stop-actions">' +
            '<button class="stop-dm" type="button" data-copy-dm="' + stop.cat.id + '">Copy Korean DM</button>' +
            bookActionsHtml(pick) +
            '</div>';
        }
      }
    }

    return '<div class="stop' + (stop.type === 'break' ? ' stop--break' : '') + '">' +
      '<div class="stop-time"><b>' + hhmm(stop.start) + '</b><span>' + stop.dur + ' min</span></div>' +
      '<div class="stop-main"><div class="stop-head"><h3 class="stop-title">' + esc(stop.title) + '</h3>' +
      '<span class="stop-price-pill">' + priceLabel + '</span></div>' + body + '</div>' +
      '</div>';
  }

  function renderPlan() {
    if (!plan) return;
    var hood = plan.hood;
    var previewCats = plan.serviceStops.slice(0, 2).map(function (s) { return s.cat.id; });
    var previewCards = D.cards.filter(function (c) { return previewCats.indexOf(c.cat) > -1; }).slice(0, 2);

    var pills = '<span class="pill pill--strong">' + hhmm(plan.startMin) + ' — ' + hhmm(plan.endMin) + '</span>' +
      '<span class="pill">' + esc(plan.budget.label) + '</span>' +
      '<span class="pill">' + plan.bookingStops + ' stops</span>' +
      '<span class="pill pill--rose">' + esc(COMFORT[state.comfort].pill) + '</span>' +
      '<span class="pill">' + esc(hood.station) + '</span>';

    var html = '<div class="plan-hero">' +
      '<p class="eyebrow">' + (state.unlocked ? 'Your Glow Day' : 'Free preview') + ' · ' + esc(hood.short) + ' · ' + esc(plan.pace.label) + '</p>' +
      '<h2 class="plan-title">One day in <em>' + esc(hood.short) + '</em>.</h2>' +
      '<div class="pills plan-pills">' + pills + '</div>' +
      '<div class="plan-share">' +
        '<button class="btn btn-cream btn-sm" type="button" id="share-plan">Share itinerary</button>' +
        '<span class="plan-share-note">Copies a link to this exact day.</span>' +
      '</div>';

    if (!state.unlocked) {
      html += '<form class="unlock-form" id="unlock-form" novalidate>' +
        '<label class="sr-only" for="unlock-email" hidden>Email</label>' +
        '<input id="unlock-email" name="email" type="email" placeholder="you@example.com" autocomplete="email" required>' +
        '<button class="btn btn-rose" type="submit">Unlock — free</button>' +
        '</form>' +
        '<p class="plan-fine">Every salon, the DM builder and 8 cards · free in beta.</p>' +
        '<button class="link-btn" type="button" id="dm-message-copy">Prefer Instagram? DM @glowdayseoul</button>';
    } else {
      html += '<div class="plan-cta">' +
        '<a class="btn btn-rose" href="#kit-dm">Copy the Korean DMs</a>' +
        '<button class="btn btn-ghost-cream" type="button" id="copy-plan">Copy the plan</button>' +
        '</div>' +
        '<p class="plan-fine">Prices are quoted by each salon in your DM · you pay them directly.</p>';
    }
    html += '</div>';

    html += '<div class="timeline">';
    plan.stops.forEach(function (s, i) { html += stopHtml(s, i, previewCats); });
    html += '<p class="timeline-hint">Google Maps for pins · Naver Map for walking in Seoul.</p>';
    html += '</div>';

    // Olive Young notes
    html += '<div class="oy-block"><h3>Olive Young, the short version</h3><ul class="oy-list">' +
      D.oliveYoungTips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>';

    if (!state.unlocked) {
      html += '<div class="kit">' +
        '<div class="kit-head"><h3>Two of your show-this cards</h3><p>Tap to enlarge</p></div>' +
        '<div class="card-grid">' + previewCards.map(kcardHtml).join('') + '</div>' +
        '</div>';
    } else {
      html += '<div class="kit">' +
        '<div class="kit-head"><h3>Your full Glow Day kit</h3><p>' + plan.bookingStops + ' stops · ' + esc(hood.short) + '</p></div>' +
        dmSectionHtml() +
        '<div class="kit-head" style="margin-top:22px"><h3>Show this in the chair</h3><p>8 cards · tap to enlarge</p></div>' +
        '<div class="card-grid card-grid--4">' + D.cards.map(kcardHtml).join('') + '</div>' +
        '<div class="kit-cols">' +
          '<div class="panel"><h4>Booking checklist</h4><div class="check-list">' + checklistHtml() + '</div></div>' +
          '<div class="panel"><h4>Before the day</h4><ul>' + D.prepTips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>' +
        '</div>' +
        '<div class="kit-actions">' +
          '<button class="btn btn-ghost" type="button" id="print-plan">Print / save as PDF</button>' +
          '<button class="btn btn-ghost" type="button" id="restart">Start over</button>' +
        '</div>' +
        '</div>';
    }

    $('#plan-body').innerHTML = html;
    bindPlan();
  }

  function kcardHtml(card) {
    var cat = catOf(card.cat);
    return '<button type="button" class="kcard" data-card="' + card.id + '">' +
      '<span class="kcard-cat">' + esc(cat.short) + '</span>' +
      '<span class="kcard-ko" data-ko>' + esc(card.ko) + '</span>' +
      '<span class="kcard-en">' + esc(card.en) + '</span>' +
      '<span class="kcard-hint">Tap to enlarge</span>' +
      '</button>';
  }

  function checklistHtml() {
    return D.checklist.map(function (item, i) {
      var done = !!state.checks['c' + i];
      return '<label class="check-item' + (done ? ' is-done' : '') + '">' +
        '<input type="checkbox" data-check="c' + i + '"' + (done ? ' checked' : '') + '>' +
        '<span class="check-box" aria-hidden="true">✓</span><span>' + esc(item) + '</span></label>';
    }).join('');
  }

  /* ── DM builder ──────────────────────────────────────────────────────── */
  function dmDefaults() {
    var d = state.dm || {};
    var start = plan ? plan.serviceStops[0] : null;
    var out = {
      name: d.name || '',
      date: d.date || isoDate(new Date(Date.now() + 7 * 864e5)),
      time: d.time || (start ? hhmmInput(start.start) : '11:00'),
      party: d.party || '1'
    };
    return out;
  }
  function isoDate(d) {
    var off = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - off).toISOString().slice(0, 10);
  }
  function koDate(iso) {
    if (!iso) return D.ko.datePlaceholder;
    var p = iso.split('-');
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    var wd = D.ko.weekdays[d.getDay()];
    return (+p[1]) + D.ko.month + ' ' + (+p[2]) + D.ko.day + ' (' + wd + ')';
  }
  function enDate(iso) {
    if (!iso) return '[date]';
    var p = iso.split('-');
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    var m = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][d.getMonth()];
    var wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()];
    return m + ' ' + (+p[2]) + ' (' + wd + ')';
  }
  function koTime(t) {
    if (!t) return D.ko.timePlaceholder;
    var p = t.split(':'), h = +p[0], min = p[1] || '00';
    var ap = h < 12 ? D.ko.am : D.ko.pm;
    var h12 = h % 12 === 0 ? 12 : h % 12;
    return ap + ' ' + h12 + ':' + min;
  }
  function enTime(t) {
    if (!t) return '[time]';
    var p = t.split(':'), h = +p[0], min = p[1] || '00';
    var ap = h < 12 ? 'am' : 'pm';
    var h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + ':' + min + ' ' + ap;
  }
  function fill(str, map) {
    return String(str).replace(/\{(\w+)\}/g, function (m, k) { return map[k] != null ? map[k] : m; });
  }
  function dmFor(stop, form) {
    var tpl = D.dm[stop.cat.id];
    var tail = D.comfortTail[state.comfort] || D.comfortTail.none;
    var name = form.name.trim() || '○○○';
    var party = String(form.party || '1');
    var koMap = { venue: stop.venue ? stop.venue.ko : '', venueEn: stop.venue ? stop.venue.name : '', name: name, date: koDate(form.date), time: koTime(form.time), party: party };
    var enMap = { venue: stop.venue ? stop.venue.ko : '', venueEn: stop.venue ? stop.venue.name : '', name: name, date: enDate(form.date), time: enTime(form.time), party: party + (party === '1' ? ' person' : ' people') };
    return {
      ko: fill(tpl.ko, koMap) + fill(tail.ko, koMap),
      en: fill(tpl.en, enMap) + (tail.en ? ' ' + fill(tail.en, enMap) : '')
    };
  }

  function dmSectionHtml() {
    var form = dmDefaults();
    var stops = plan.serviceStops.filter(function (s) { return s.cat.id !== 'oliveyoung'; });
    var html = '<div class="dm" id="kit-dm">' +
      '<div class="kit-head" style="margin-bottom:12px"><h3>Your booking messages</h3><p>Korean · English below</p></div>' +
      '<div class="dm-form">' +
        '<div class="field"><label for="dm-name">Name on the booking</label><input id="dm-name" type="text" placeholder="e.g. Hannah" value="' + esc(form.name) + '"></div>' +
        '<div class="field"><label for="dm-date">Date</label><input id="dm-date" type="date" value="' + esc(form.date) + '"></div>' +
        '<div class="field"><label for="dm-time">Time</label><input id="dm-time" type="time" value="' + esc(form.time) + '"></div>' +
        '<div class="field"><label for="dm-party">Party</label><select id="dm-party">' +
          [1, 2, 3, 4].map(function (n) { return '<option value="' + n + '"' + (String(n) === String(form.party) ? ' selected' : '') + '>' + n + '</option>'; }).join('') +
        '</select></div>' +
      '</div>' +
      '<div class="dm-cards">';

    stops.forEach(function (stop) {
      var m = dmFor(stop, form);
      html += '<div class="dm-card">' +
        '<div class="dm-card-head"><h4>' + esc(stop.cat.short) + ' · ' + esc(stop.venue ? stop.venue.name : '') + '</h4>' +
        '<div class="dm-card-actions"><button class="dm-copy" type="button" data-copy-dm="' + stop.cat.id + '">Copy</button>' + bookActionsHtml(stop.venue) + '</div></div>' +
        '<div class="dm-body"><p class="dm-ko" data-ko data-dm-ko="' + stop.cat.id + '">' + esc(m.ko) + '</p>' +
        '<p class="dm-en" data-dm-en="' + stop.cat.id + '">' + esc(m.en) + '</p></div>' +
        '</div>';
    });

    html += '</div></div>';
    return html;
  }

  function refreshDm() {
    if (!plan) return;
    var form = readDmForm();
    state.dm = { name: form.name, date: form.date, time: form.time, party: form.party };
    save();
    plan.serviceStops.forEach(function (stop) {
      if (stop.cat.id === 'oliveyoung') return;
      var m = dmFor(stop, form);
      var ko = $('[data-dm-ko="' + stop.cat.id + '"]');
      var en = $('[data-dm-en="' + stop.cat.id + '"]');
      if (ko) ko.textContent = m.ko;
      if (en) en.textContent = m.en;
    });
  }
  function readDmForm() {
    return {
      name: ($('#dm-name') && $('#dm-name').value) || '',
      date: ($('#dm-date') && $('#dm-date').value) || '',
      time: ($('#dm-time') && $('#dm-time').value) || '',
      party: ($('#dm-party') && $('#dm-party').value) || '1'
    };
  }

  /* ── plan bindings ───────────────────────────────────────────────────── */
  function bindPlan() {
    var form = $('#unlock-form');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var input = $('#unlock-email');
        var val = (input.value || '').trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val)) {
          input.focus();
          toast('That email address looks incomplete.');
          return;
        }
        state.email = val;
        unlock('email');
      });
    }
    var dmBtn = $('#dm-message-copy');
    if (dmBtn) {
      dmBtn.addEventListener('click', function () {
        var msg = 'Hi! I built a Glow Day in ' + plan.hood.short + ' (' + state.services.length + ' stops). Could you send me the full kit?';
        copy(msg, 'DM message copied — open Instagram and paste it.');
        track('dm_clicked');
      });
    }
    var dmInputs = $$('#dm-name, #dm-date, #dm-time, #dm-party');
    dmInputs.forEach(function (el) { el.addEventListener('input', refreshDm); el.addEventListener('change', refreshDm); });

    var copyPlan = $('#copy-plan');
    if (copyPlan) copyPlan.addEventListener('click', function () { copy(plainPlan(), 'Plan copied.'); track('plan_copied', { hood: state.hood }); });
    var shareBtn = $('#share-plan');
    if (shareBtn) {
      shareBtn.addEventListener('click', function () {
        copy(planUrl(), 'Link copied — send it to whoever is coming.');
        track('share_link_copied', { hood: state.hood, stops: plan.bookingStops });
      });
    }
    var printBtn = $('#print-plan');
    if (printBtn) printBtn.addEventListener('click', function () { window.print(); track('plan_print'); });
    var restart = $('#restart');
    if (restart) {
      restart.addEventListener('click', function () {
        state.step = 1; state.hood = null; state.services = []; state.budget = null;
        state.pace = null; state.comfort = null; state.completed = false; state.checks = {};
        save(); renderQuiz();
        try { history.replaceState(null, '', location.pathname); } catch (e) {}
        $('#plan').hidden = true;
        goStep(1);
        track('restart');
      });
    }

    // reveal on scroll for the two preview cards
    $$('.kcard', $('#plan-body')).forEach(function (el, i) {
      el.style.animationDelay = (i * 40) + 'ms';
    });
  }

  // Delegated once: the plan body is re-rendered on every unlock, so its click
  // handler lives here rather than in bindPlan (which would stack duplicates).
  function onPlanClick(e) {
    var copyBtn = e.target.closest('[data-copy-dm]');
    if (copyBtn) {
      var id = copyBtn.getAttribute('data-copy-dm');
      var el = $('[data-dm-ko="' + id + '"]');
      if (el) {
        copy(el.textContent, 'Korean message copied.');
        var dmData = { cat: id };
        var stop = plan && plan.serviceStops.filter(function (s) { return s.cat.id === id; })[0];
        if (stop && stop.venue) dmData.name = stop.venue.name;
        track('dm_copied', dmData);
      }
      return;
    }
    var tracked = e.target.closest('[data-track]');
    if (tracked) trackLinkClick(tracked);

    var chk = e.target.closest('input[data-check]');
    if (chk) {
      state.checks[chk.getAttribute('data-check')] = chk.checked;
      save();
      var label = chk.closest('.check-item');
      if (label) label.classList.toggle('is-done', chk.checked);
    }
  }

  function unlock(via) {
    state.unlocked = true;
    save();
    plan = lastPlan || computePlan();
    lastPlan = plan;
    renderPlan();
    toast(via === 'email' ? 'Unlocked — the full kit is below.' : 'Unlocked.');
    track('kit_unlocked', { via: via });
    var kit = $('.kit');
    if (kit) kit.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function plainPlan() {
    var L = [];
    var hood = plan.hood;
    L.push('GLOW DAY SEOUL — ' + hood.name + ' · ' + plan.pace.label + ' · ' + COMFORT[state.comfort].label);
    L.push(hhmm(plan.startMin) + ' – ' + hhmm(plan.endMin) + ' · ' + plan.serviceStops.length + ' stops · per person');
    L.push('');
    plan.stops.forEach(function (s) {
      L.push(hhmm(s.start) + '  ' + s.title + (s.venue ? ' — ' + s.venue.name + ' (' + s.venue.station + ')' : ''));
      if (s.venue && s.venue.ig) L.push('        https://www.instagram.com/' + s.venue.ig + '/');
      if (s.venue && s.venue.bookingUrl) L.push('        ' + s.venue.bookingUrl);
      if (s.venue) L.push('        ' + mapsUrl(s.venue));
      if (s.cat) {
        var card = D.cards.filter(function (c) { return c.cat === s.cat.id; })[0];
        if (card) L.push('        Say: ' + card.ko + ' / ' + card.en);
      }
    });
    L.push('');
    L.push('Prices: ask each salon in your booking DM — they quote before you book.');
    L.push('Recommended picks, not partners. Checked December 2026.');
    return L.join('\n');
  }

  /* ── show-this cards + lightbox ──────────────────────────────────────── */
  var lightbox = $('#lightbox');
  var lightboxInner = $('#lightbox-inner');

  function openCard(id) {
    var card = D.cards.filter(function (c) { return c.id === id; })[0];
    if (!card) return;
    var cat = catOf(card.cat);
    lightboxInner.innerHTML = '<div class="showcard">' +
      '<div class="showcard-top"><span class="showcard-label">Show this · ' + esc(cat.short) + '</span>' +
      '<button class="showcard-close" type="button" aria-label="Close">✕</button></div>' +
      '<div class="showcard-body"><p class="showcard-ko" data-ko>' + esc(card.ko) + '</p>' +
      '<p class="showcard-en">' + esc(card.en) + '</p></div>' +
      '<div class="showcard-foot"><span>Glow Day Seoul</span><span>' + esc(card.title) + '</span></div>' +
      '</div><p class="showcard-hint">Hold the screen up to the artist — the Korean line is what they read.</p>';
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    track('card_opened', { card: id, cat: card.cat });
    var close = $('.showcard-close', lightboxInner);
    if (close) close.focus();
  }
  function closeCard() {
    lightbox.hidden = true;
    lightboxInner.innerHTML = '';
    document.body.style.overflow = '';
  }
  lightbox.addEventListener('click', function (e) {
    if (e.target === lightbox || e.target.closest('.showcard-close')) closeCard();
  });

  /* ── taxi card: the one screen you hand to a driver ──────────────────── */
  var driverEl = $('#driver');
  var driverInner = $('#driver-inner');
  var wakeLock = null;

  // long Korean names get a smaller line so nothing ever runs off the screen
  function driverSize(ko) {
    var n = String(ko).replace(/\s/g, '').length;
    return n <= 4 ? 'is-xl' : (n <= 6 ? 'is-lg' : 'is-md');
  }

  function openDriver(idx) {
    var v = D.venues[+idx];
    if (!v) return;
    var hood = hoodOf(v.hood);
    driverInner.innerHTML =
      '<p class="driver-lead" data-ko>' + esc(D.ko.driver.lead) + '</p>' +
      '<p class="driver-ko ' + driverSize(v.ko) + '" data-ko>' + esc(v.ko) + '</p>' +
      '<p class="driver-where"><span data-ko>' + esc(hood.stationKo + ' ' + D.ko.driver.near) + '</span></p>' +
      '<p class="driver-en">' + esc(v.name) + ' · ' + esc(hood.short) + '</p>';
    driverEl.hidden = false;
    document.body.style.overflow = 'hidden';
    track('driver_card_opened', { name: v.name, hood: v.hood });
    // move focus into the dialog without drawing a ring on a button nobody asked for
    driverInner.focus();
    // keep the screen awake while it lies on the passenger seat
    if (navigator.wakeLock && navigator.wakeLock.request) {
      navigator.wakeLock.request('screen').then(function (l) { wakeLock = l; }, function () {});
    }
  }
  function closeDriver() {
    if (!driverEl) return;
    driverEl.hidden = true;
    driverInner.innerHTML = '';
    document.body.style.overflow = '';
    if (wakeLock) { try { wakeLock.release(); } catch (e) {} wakeLock = null; }
  }
  if (driverEl) {
    driverEl.addEventListener('click', function (e) {
      if (e.target === driverEl || e.target.closest('#driver-close')) closeDriver();
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!lightbox.hidden) closeCard();
    else if (driverEl && !driverEl.hidden) closeDriver();
  });

  document.addEventListener('click', function (e) {
    var cardBtn = e.target.closest('[data-card]');
    if (cardBtn) { e.preventDefault(); openCard(cardBtn.getAttribute('data-card')); return; }
    var drvBtn = e.target.closest('[data-driver]');
    if (drvBtn) { e.preventDefault(); openDriver(drvBtn.getAttribute('data-driver')); }
  });

  /* ── picks ───────────────────────────────────────────────────────────── */
  var picksHood = 'all', picksCat = 'all';
  var picksGrid = $('#picks-grid');
  var picksHoods = $('#picks-hoods');
  var picksCats = $('#picks-cats');

  function renderFilters() {
    var h = '<button class="filter' + (picksHood === 'all' ? ' is-active' : '') + '" data-filter-hood="all">All</button>';
    D.neighborhoods.forEach(function (n) {
      h += '<button class="filter' + (picksHood === n.id ? ' is-active' : '') + '" data-filter-hood="' + n.id + '">' + esc(n.short) + '</button>';
    });
    picksHoods.innerHTML = h;

    var c = '<button class="filter' + (picksCat === 'all' ? ' is-active' : '') + '" data-filter-cat="all">All treatments</button>';
    D.categories.filter(function (x) { return x.id !== 'oliveyoung'; }).forEach(function (x) {
      c += '<button class="filter' + (picksCat === x.id ? ' is-active' : '') + '" data-filter-cat="' + x.id + '">' + esc(x.short) + '</button>';
    });
    picksCats.innerHTML = c;
  }

  function renderPicks() {
    var list = D.venues.filter(function (v) {
      return (picksHood === 'all' || v.hood === picksHood) && (picksCat === 'all' || v.cat === picksCat);
    });
    picksGrid.innerHTML = list.map(function (v) {
      var cat = catOf(v.cat);
      var idx = D.venues.indexOf(v);
      return '<article class="pick">' +
        '<p class="pick-cat">' + esc(cat.short) + ' · ' + esc(hoodOf(v.hood).short) + '</p>' +
        '<div class="pick-top"><h3>' + esc(v.name) + '</h3><span class="pick-en">EN OK</span></div>' +
        '<p class="pick-station">' + esc(v.station) + '</p>' +
        '<p class="pick-hook">' + esc(v.note) + '</p>' +
        '<div class="pick-links">' +
          '<a class="venue-link" href="' + mapsUrl(v) + '" target="_blank" rel="noopener" data-track="map_clicked" data-kind="google" data-venue="' + idx + '">Google Maps</a>' +
          '<a class="venue-link" href="' + naverUrl(v) + '" target="_blank" rel="noopener" data-track="map_clicked" data-kind="naver" data-venue="' + idx + '">Naver Map</a>' +
          (v.ig
            ? '<a class="venue-link" href="https://www.instagram.com/' + encodeURIComponent(v.ig) + '/" target="_blank" rel="noopener" data-track="salon_link_clicked" data-kind="instagram" data-venue="' + idx + '">@' + esc(v.ig) + '</a>'
            : '<span class="venue-tag">Instagram unconfirmed</span>') +
          '<span class="venue-tag">Price in DM</span>' +
          '<button type="button" class="venue-link--btn" data-driver="' + idx + '">Show driver</button>' +
        '</div>' +
        '</article>';
    }).join('');
  }

  if (picksHoods) {
    picksHoods.addEventListener('click', function (e) {
      var b = e.target.closest('[data-filter-hood]');
      if (!b) return;
      picksHood = b.getAttribute('data-filter-hood');
      renderFilters(); renderPicks();
    });
    picksCats.addEventListener('click', function (e) {
      var b = e.target.closest('[data-filter-cat]');
      if (!b) return;
      picksCat = b.getAttribute('data-filter-cat');
      renderFilters(); renderPicks();
    });
    picksGrid.addEventListener('click', function (e) {
      var t = e.target.closest('[data-track]');
      if (t) trackLinkClick(t);
    });
  }

  /* ── copy / toast ────────────────────────────────────────────────────── */
  var toastEl = $('#toast');
  var toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 2600);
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
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('Select the text and copy it manually.'); }
      document.body.removeChild(ta);
    }
  }

  /* ── boot ────────────────────────────────────────────────────────────── */
  function boot() {
    var planBody = $('#plan-body');
    if (planBody) planBody.addEventListener('click', onPlanClick);
    renderFilters();
    renderPicks();

    var shared = fromUrl();
    if (shared) track('plan_from_url', { hood: state.hood, stops: state.services.length });
    var refHost = null;
    try { if (document.referrer) refHost = new URL(document.referrer).hostname; } catch (e) {}

    if (state.completed && state.hood && state.budget && state.pace && state.comfort && state.services.length >= 2) {
      plan = computePlan(); lastPlan = plan;
      renderPlan();
      $('#plan').hidden = false;
      state.step = 4;
    }
    renderQuiz();
    track('page_view', { ref: refHost, path: location.pathname });

    // a shared link should land on the day itself, not on the quiz
    if (shared && !$('#plan').hidden) {
      var root = document.documentElement;
      var prev = root.style.scrollBehavior;
      root.style.scrollBehavior = 'auto';
      window.scrollTo(0, $('#plan').getBoundingClientRect().top + window.pageYOffset - 72);
      root.style.scrollBehavior = prev;
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
