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
  var BUDGETS = {
    u100: { label: 'Under $100',   max: 100 },
    b200: { label: '$100 – $200',  max: 200 },
    b350: { label: '$200 – $350',  max: 350 },
    plus: { label: '$350 +',       max: null }
  };
  var COMFORT = {
    none:        { label: 'No Korean at all', phrase: 'Built for zero Korean' },
    little:      { label: 'A little Korean', phrase: 'Built for a little Korean' },
    comfortable: { label: 'Comfortable in Korean', phrase: 'Built for comfortable Korean' }
  };
  var LUNCH = { low: 15000, high: 35000, mid: 25000, label: 'Lunch & café break', dur: 'break' };
  var OY = { low: 30000, high: 90000, mid: 55000 };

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

  function track(name, data) {
    var payload = { event: name, ts: new Date().toISOString(), utm: utm };
    if (data) Object.keys(data).forEach(function (k) { payload[k] = data[k]; });
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(payload);
    try {
      var q = JSON.parse(localStorage.getItem('gds.events') || '[]');
      q.push(payload);
      localStorage.setItem('gds.events', JSON.stringify(q.slice(-120)));
    } catch (e) {}
    var endpoint = document.documentElement.getAttribute('data-analytics-endpoint');
    if (endpoint && navigator.sendBeacon) {
      try { navigator.sendBeacon(endpoint, new Blob([JSON.stringify(payload)], { type: 'application/json' })); } catch (e) {}
    }
  }

  /* ── format helpers ──────────────────────────────────────────────────── */
  function usd(krw) { return Math.round(krw / RATE); }
  function won(n) { return '₩' + Math.round(n).toLocaleString('en-US'); }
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
  function venuePrice(v) {
    var p = priceRange(v);
    if (!p) return 'Price on request';
    if (p.from) return 'from ' + won(p.low);
    if (p.low === p.high) return won(p.low);
    return won(p.low) + ' – ' + won(p.high);
  }
  function venuePriceUsd(v) {
    var p = priceRange(v);
    if (!p) return '';
    if (p.from) return '$' + usd(p.low) + '+';
    if (p.low === p.high) return '$' + usd(p.low);
    return '$' + usd(p.low) + '–$' + usd(p.high);
  }
  function usdRange(low, high) {
    var a = usd(low), b = usd(high);
    return a === b ? '$' + a : '$' + a + ' – $' + b;
  }
  function catOf(id) { for (var i = 0; i < D.categories.length; i++) if (D.categories[i].id === id) return D.categories[i]; return null; }
  function hoodOf(id) { for (var i = 0; i < D.neighborhoods.length; i++) if (D.neighborhoods[i].id === id) return D.neighborhoods[i]; return null; }
  function venuesOf(hood, cat) { return D.venues.filter(function (v) { return v.hood === hood && v.cat === cat; }); }
  function mapsUrl(v) {
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(v.ko + ' ' + hoodOf(v.hood).short + ' ' + D.mapsSuffix);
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
      html += '<p class="quiz-sub">Pick the neighbourhood you would rather not commute out of. Everything in your day stays inside it.</p>';
      html += '<div class="opt-grid">';
      D.neighborhoods.forEach(function (h, i) {
        var sel = state.hood === h.id;
        html += '<button type="button" class="opt' + (sel ? ' is-selected' : '') + '" data-hood="' + h.id + '" aria-pressed="' + sel + '">' +
          '<span class="opt-num">' + ROMAN[i] + '</span>' +
          '<span class="opt-title">' + esc(h.name) + '</span>' +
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
      html += '<h3 class="quiz-q">What is the budget?</h3>';
      html += '<p class="quiz-sub">For the whole day, per person, treatments included. Shopping and lunch are counted too.</p>';
      html += '<div class="opt-grid">';
      var budgets = [
        ['u100', 'Under $100', 'One or two stops, chosen carefully.'],
        ['b200', '$100 – $200', 'Two or three stops, nothing skipped.'],
        ['b350', '$200 – $350', 'Four or five stops, a premium room or two.'],
        ['plus', '$350 +', 'The full day, premium picks, no compromise.']
      ];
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
      html += '<p class="quiz-sub">Pace sets the start time and the gaps. Your Korean level changes how the booking messages are written.</p>';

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
      state.hood = hood; state.step = 2; save(); track('step_complete', { step: 1, hood: hood });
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
      state.budget = bud; state.step = 4; save(); track('step_complete', { step: 3, budget: bud });
      renderQuiz();
      return;
    }
    if (pace) {
      state.pace = pace; save(); track('step_complete', { step: 4, part: 'pace', pace: pace });
      renderQuiz(); return;
    }
    if (comfort) {
      state.comfort = comfort; save(); track('step_complete', { step: 4, part: 'comfort', comfort: comfort });
      renderQuiz(); return;
    }
    if (btn.id === 'quiz-build') build();
  });

  quizContinue.addEventListener('click', function () {
    if (state.services.length < 2) return;
    track('step_complete', { step: 2, services: state.services.slice() });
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

    // totals
    var low = 0, high = 0, anyFrom = false;
    chosen.forEach(function (v) {
      var p = priceRange(v);
      if (!p) return;
      low += p.low; high += p.high;
      if (p.from) anyFrom = true;
    });
    if (hasLunch) { low += LUNCH.low; high += LUNCH.high; }
    if (cats.indexOf('oliveyoung') > -1) { low += OY.low; high += OY.high; }

    var cap = budget.max;
    var check;
    if (!cap) {
      check = 'Premium day: the picks here are the top of each neighbourhood, so budget is not the limit. The figure above is what those rooms cost.';
    } else if (usd(high) <= cap) {
      check = 'Comfortably inside your ' + budget.label + ' budget — even at the higher end.';
      if (usd(high) < cap * 0.8) check += ' There is room left: add a stop, or take the longer course.';
    } else if (usd(low) <= cap) {
      check = 'Fits your ' + budget.label + ' budget at entry price. Premium courses push it about $' + (usd(high) - cap) + ' over — worth confirming the course price in your DM.';
    } else {
      var over = usd(low) - cap;
      check = over <= 10
        ? 'Just $' + over + ' over the ' + budget.label + ' band at entry price — a shorter course, or one stop fewer, closes the gap.'
        : 'Entry prices alone come to about $' + usd(low) + ' — roughly $' + over + ' above the ' + budget.label + ' band. Trim one stop and the rest still fits.';
    }

    var strip = stops.filter(function (s) { return s.type === 'service'; });

    return {
      hood: hood, pace: pace, budget: budget, cats: cats, stops: stops,
      startMin: stops.length ? stops[0].start : pace.start,
      endMin: stops.length ? stops[stops.length - 1].end : pace.start,
      low: low, high: high, anyFrom: anyFrom, check: check,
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
    var sec = $('#plan');
    sec.hidden = false;
    track('quiz_complete', {
      hood: state.hood, services: state.services.slice(), budget: state.budget,
      pace: state.pace, comfort: state.comfort, stops: plan.bookingStops,
      usd_low: usd(plan.low), usd_high: usd(plan.high)
    });
    sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function venueCardHtml(v, showKorean) {
    var card = showKorean ? D.cards.filter(function (c) { return c.cat === v.cat; })[0] : null;
    var links = '<div class="venue-links-l">' +
      '<a class="venue-link" href="' + mapsUrl(v) + '" target="_blank" rel="noopener" data-track="venue_maps" data-name="' + esc(v.name) + '">Google Maps</a>';
    if (v.ig) {
      links += '<a class="venue-link" href="https://www.instagram.com/' + encodeURIComponent(v.ig) + '/" target="_blank" rel="noopener" data-track="venue_ig" data-name="' + esc(v.name) + '">@' + esc(v.ig) + '</a>';
    } else {
      links += '<span class="venue-tag">Instagram unconfirmed</span>';
    }
    links += '</div>';
    if (card) {
      links += '<button type="button" class="venue-card-btn" data-card="' + card.id + '">Show in Korean</button>';
    }
    return '<div class="venue">' +
      '<div class="venue-top"><p class="venue-name">' + esc(v.name) + '</p><span class="venue-price">' + venuePriceUsd(v) + '</span></div>' +
      '<p class="venue-meta">' + venuePrice(v) + ' · ' + esc(v.station) + '</p>' +
      '<div class="venue-links">' + links + '</div>' +
      '</div>';
  }

  function stopHtml(stop, idx, previewCats) {
    var locked = !state.unlocked && previewCats && previewCats.indexOf(stop.cat) === -1 && stop.type === 'service';
    var priceCell = '';

    if (stop.type === 'break') {
      priceCell = '<div class="stop-price"><b>$' + usd(LUNCH.low) + '–$' + usd(LUNCH.high) + '</b><span>' + won(LUNCH.low) + ' – ' + won(LUNCH.high) + '</span><em>typical, per person</em></div>';
    } else if (stop.venue) {
      var p = priceRange(stop.venue);
      if (p) {
        priceCell = '<div class="stop-price"><b>' + usdRange(p.low, p.high) + '</b><span>' +
          (p.from ? 'from ' : (p.low === p.high ? '' : '≈')) + won(p.low) +
          (p.from || p.low === p.high ? '' : ' – ' + won(p.high)) + '</span><em>typical, per person</em></div>';
      } else {
        priceCell = '<div class="stop-price"><b>On request</b><span>Ask in the DM</span></div>';
      }
    }

    var body = '<p class="stop-why">' + esc(stop.why) + '</p>' +
      '<p class="stop-tip"><b>' + (stop.type === 'break' ? 'Note' : 'Booking tip') + '</b>' + esc(stop.tip) + '</p>';

    if (stop.type === 'service' && stop.venues.length) {
      if (locked) {
        var priceSpan = stop.venues.map(function (v) { return priceRange(v); }).filter(Boolean);
        var lo = priceSpan.reduce(function (s, p) { return s + p.low; }, 0);
        var hi = priceSpan.reduce(function (s, p) { return s + p.high; }, 0);
        body += '<div class="stop-locked"><span class="lock-pill">Locked</span>' +
          '<span><b>' + stop.venues.length + ' recommended salons</b> · ' + (priceSpan.length ? usdRange(lo, hi) + ' · ' : '') + 'unlocks in the full kit</span></div>';
      } else {
        var showKorean = true;
        body += '<div class="stop-venues">' + stop.venues.slice(0, 2).map(function (v) { return venueCardHtml(v, showKorean); }).join('') + '</div>';
      }
    }

    return '<div class="stop' + (stop.type === 'break' ? ' stop--break' : '') + '">' +
      '<div class="stop-time"><b>' + hhmm(stop.start) + '</b><span>' + stop.dur + ' min</span></div>' +
      '<div class="stop-main"><h3 class="stop-title">' + esc(stop.title) + '</h3>' + body + '</div>' +
      priceCell +
      '</div>';
  }

  function renderPlan() {
    if (!plan) return;
    var hood = plan.hood;
    var previewCats = plan.serviceStops.slice(0, 2).map(function (s) { return s.cat; });
    var previewCards = D.cards.filter(function (c) { return previewCats.indexOf(c.cat) > -1; }).slice(0, 2);
    var allCards = previewCats.length ? previewCats : [];

    var html = '<div class="plan-hero">' +
      '<p class="eyebrow">' + (state.unlocked ? 'Your Glow Day' : 'Your free preview') + ' · ' + esc(hood.short) + ' · ' + esc(plan.pace.label) + ' · ' + esc(COMFORT[state.comfort].label) + '</p>' +
      '<h2 class="plan-title">One day in <em>' + esc(hood.short) + '</em>,<br>beautifully in order.</h2>' +
      '<dl class="plan-stats">' +
        '<div class="plan-stat"><dt>Day runs</dt><dd>' + hhmm(plan.startMin) + ' — ' + hhmm(plan.endMin) + '<small>' + plan.bookingStops + ' booked stops · ' + plan.pace.buffer + ' min between</small></dd></div>' +
        '<div class="plan-stat"><dt>Estimated total</dt><dd>' + usdRange(plan.low, plan.high) + '<small>≈' + won(plan.low) + ' – ' + won(plan.high) + ' · per person</small></dd></div>' +
        '<div class="plan-stat"><dt>Home base</dt><dd>' + esc(hood.station) + '<small>' + esc(hood.line) + '</small></dd></div>' +
      '</dl>' +
      '<p class="plan-check"><b>Budget check:</b> ' + esc(plan.check) + ' <span>Figures use a planning rate of ₩1,400 = $1.</span></p>' +
      '<div class="plan-chips">' +
        plan.serviceStops.map(function (s) { return '<span class="chip chip--solid">' + esc(s.cat.short) + '</span>'; }).join('<span class="arrow">→</span>') +
      '</div>' +
      '<p class="plan-note"><b>' + esc(COMFORT[state.comfort].phrase) + ':</b> ' +
        (state.comfort === 'comfortable'
          ? 'your booking messages are written plainly in Korean, no English fallback needed — the show-this cards are still there for the chair.'
          : 'big show-this cards and copy-paste booking DMs lead the plan, so you never have to speak to book.') +
        ' You pay each salon directly; nothing is booked through us.</p>' +
      '</div>';

    html += '<div class="timeline">';
    plan.stops.forEach(function (s, i) { html += stopHtml(s, i, previewCats); });
    html += '</div>';

    // Olive Young notes
    html += '<div class="oy-block"><h3>Olive Young, the short version</h3><ul class="oy-list">' +
      D.oliveYoungTips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>';

    if (!state.unlocked) {
      html += '<div class="unlock">' +
        '<h3>Your Korean booking kit is ready</h3>' +
        '<p class="unlock-lede">The preview shows the day and the first two stops. The full kit adds the salons for every stop, the Korean DM builder, all eight show-this cards, and the booking checklist. Free during beta.</p>' +
        '<form class="unlock-form" id="unlock-form" novalidate>' +
          '<label class="sr-only" for="unlock-email" hidden>Email</label>' +
          '<input id="unlock-email" name="email" type="email" placeholder="you@example.com" autocomplete="email" required>' +
          '<button class="btn btn-rose" type="submit">Get the full plan — $0 today</button>' +
        '</form>' +
        '<p class="unlock-fine">Beta build: the full kit unlocks on this device straight away, and nothing is charged or emailed today. No card, no account.</p>' +
        '<div class="unlock-or">or</div>' +
        '<div class="unlock-dm"><p>Prefer Instagram?<small>The same kit, sent to you by DM.</small></p>' +
          '<button class="btn" type="button" id="dm-message-copy">DM @glowdayseoul</button></div>' +
        '</div>';
    }

    if (state.unlocked) {
      html += '<div class="kit">' +
        '<div class="kit-head"><h3>Your full Glow Day kit</h3><p>' + plan.bookingStops + ' stops · ' + esc(hood.short) + '</p></div>' +
        dmSectionHtml() +
        '<div class="kit-head" style="margin-top:34px"><h3>Show this in the chair</h3><p>8 cards · tap to enlarge</p></div>' +
        '<div class="card-grid card-grid--4">' + D.cards.map(kcardHtml).join('') + '</div>' +
        '<div class="kit-cols">' +
          '<div class="panel"><h4>Booking checklist</h4><div class="check-list">' + checklistHtml() + '</div></div>' +
          '<div class="panel"><h4>Before the day</h4><ul>' + D.prepTips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>' +
        '</div>' +
        '<div class="kit-actions">' +
          '<button class="btn btn-ghost" type="button" id="copy-plan">Copy this plan</button>' +
          '<button class="btn btn-ghost" type="button" id="print-plan">Print / save as PDF</button>' +
          '<button class="btn btn-ghost" type="button" id="restart">Start over</button>' +
        '</div>' +
        '</div>';
    } else {
      html += '<div class="kit">' +
        '<div class="kit-head"><h3>Two of your show-this cards</h3><p>Tap to enlarge</p></div>' +
        '<div class="card-grid">' + previewCards.map(kcardHtml).join('') + '</div>' +
        '</div>';
    }

    $('#plan-body').innerHTML = html;
    bindPlan();
    void allCards;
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
    var html = '<div class="dm">' +
      '<div class="kit-head" style="margin-bottom:14px"><h3 style="font-size:1.3rem">Your booking messages</h3><p>Korean · English below</p></div>' +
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
        '<button class="dm-copy" type="button" data-copy-dm="' + stop.cat.id + '">Copy</button></div>' +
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
        track('dm_click');
      });
    }
    var dmInputs = $$('#dm-name, #dm-date, #dm-time, #dm-party');
    dmInputs.forEach(function (el) { el.addEventListener('input', refreshDm); el.addEventListener('change', refreshDm); });

    $('#plan-body').addEventListener('click', function (e) {
      var copyBtn = e.target.closest('[data-copy-dm]');
      if (copyBtn) {
        var id = copyBtn.getAttribute('data-copy-dm');
        var el = $('[data-dm-ko="' + id + '"]');
        if (el) {
          copy(el.textContent, 'Korean message copied.');
          track('dm_copy', { cat: id });
        }
        return;
      }
      var tracked = e.target.closest('[data-track]');
      if (tracked) track(tracked.getAttribute('data-track'), { name: tracked.getAttribute('data-name') });

      var chk = e.target.closest('input[data-check]');
      if (chk) {
        state.checks[chk.getAttribute('data-check')] = chk.checked;
        save();
        var label = chk.closest('.check-item');
        if (label) label.classList.toggle('is-done', chk.checked);
      }
    });

    var copyPlan = $('#copy-plan');
    if (copyPlan) copyPlan.addEventListener('click', function () { copy(plainPlan(), 'Plan copied.'); track('plan_copy'); });
    var printBtn = $('#print-plan');
    if (printBtn) printBtn.addEventListener('click', function () { window.print(); track('plan_print'); });
    var restart = $('#restart');
    if (restart) {
      restart.addEventListener('click', function () {
        state.step = 1; state.hood = null; state.services = []; state.budget = null;
        state.pace = null; state.comfort = null; state.completed = false; state.checks = {};
        save(); renderQuiz();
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

  function unlock(via) {
    state.unlocked = true;
    save();
    plan = lastPlan || computePlan();
    lastPlan = plan;
    renderPlan();
    toast(via === 'email' ? 'Unlocked — the full kit is below.' : 'Unlocked.');
    track('unlock', { via: via, email_domain: (state.email || '').split('@')[1] || null });
    var kit = $('.kit');
    if (kit) kit.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function plainPlan() {
    var L = [];
    var hood = plan.hood;
    L.push('GLOW DAY SEOUL — ' + hood.name + ' · ' + plan.pace.label + ' · ' + COMFORT[state.comfort].label);
    L.push(hhmm(plan.startMin) + ' – ' + hhmm(plan.endMin) + ' · ' + usdRange(plan.low, plan.high) + ' (' + won(plan.low) + ' – ' + won(plan.high) + ') per person');
    L.push('');
    plan.stops.forEach(function (s) {
      L.push(hhmm(s.start) + '  ' + s.title + (s.venue ? ' — ' + s.venue.name + ' (' + s.venue.station + ')' : ''));
      if (s.venue && s.venue.ig) L.push('        https://www.instagram.com/' + s.venue.ig + '/');
      if (s.venue) L.push('        ' + mapsUrl(s.venue));
      if (s.cat) {
        var card = D.cards.filter(function (c) { return c.cat === s.cat.id; })[0];
        if (card) L.push('        Say: ' + card.ko + ' / ' + card.en);
      }
    });
    L.push('');
    L.push('Recommended picks, not partners. Checked December 2026. Planning rate 1,400 KRW = $1.');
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
    track('card_open', { card: id, cat: card.cat });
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
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !lightbox.hidden) closeCard();
  });

  document.addEventListener('click', function (e) {
    var cardBtn = e.target.closest('[data-card]');
    if (cardBtn) { e.preventDefault(); openCard(cardBtn.getAttribute('data-card')); }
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
      return '<article class="pick">' +
        '<p class="pick-cat">' + esc(cat.short) + ' · ' + esc(hoodOf(v.hood).short) + '</p>' +
        '<div class="pick-top"><h3>' + esc(v.name) + '</h3><span class="pick-price">' + venuePriceUsd(v) + '</span></div>' +
        '<p class="pick-station">' + esc(v.station) + ' · ' + venuePrice(v) + '</p>' +
        '<p class="pick-note">' + esc(v.note) + '</p>' +
        '<div class="pick-links">' +
          '<a class="venue-link" href="' + mapsUrl(v) + '" target="_blank" rel="noopener" data-track="pick_maps" data-name="' + esc(v.name) + '">Google Maps</a>' +
          (v.ig
            ? '<a class="venue-link" href="https://www.instagram.com/' + encodeURIComponent(v.ig) + '/" target="_blank" rel="noopener" data-track="pick_ig" data-name="' + esc(v.name) + '">@' + esc(v.ig) + '</a>'
            : '<span class="venue-tag">Instagram unconfirmed</span>') +
        '</div>' +
        '</article>';
    }).join('');
    track('picks_view', { hood: picksHood, cat: picksCat, count: list.length });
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
      if (t) track(t.getAttribute('data-track'), { name: t.getAttribute('data-name') });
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
    renderFilters();
    renderPicks();

    if (state.completed && state.hood && state.budget && state.pace && state.comfort && state.services.length >= 2) {
      plan = computePlan(); lastPlan = plan;
      renderPlan();
      $('#plan').hidden = false;
      state.step = 4;
    }
    renderQuiz();
    track('page_view', { ref: document.referrer || null, path: location.pathname });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
