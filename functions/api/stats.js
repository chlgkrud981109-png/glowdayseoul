/* Glow Day Seoul — funnel stats (Cloudflare Pages Function)
   Route: GET /api/stats?days=7   (or ?day=2026-12-23)

   Aggregates the append-only event entries written by /api/track into
   daily counters. This endpoint is not linked from the visitor UI; it
   returns aggregate counts only (no personal data) and is noindexed.

   Query:
     days  how many days to include, ending today in Asia/Seoul. 1-60, default 7
     day   a single KST date (YYYY-MM-DD); overrides days
*/

const CORE_FUNNEL = [
  'home_view', 'first_cta_click',
  'page_view', 'quiz_start', 'plan_built', 'kit_unlocked',
  'dm_copied', 'salon_link_clicked', 'map_clicked',
  'driver_card_opened', 'share_link_copied'
];

const KNOWN_EVENTS = new Set([
  'page_view', 'quiz_start', 'quiz_step', 'plan_built', 'kit_unlocked',
  'dm_copied', 'dm_clicked', 'salon_link_clicked', 'map_clicked',
  'driver_card_opened', 'share_link_copied', 'plan_copied', 'card_opened',
  'plan_from_url', 'restart',
  // Karrot preview build
  'shop_click', 'dm_copy', 'hood_select', 'view_switch', 'search_used',
  'haetae_open', 'haetae_prompt', 'shop_view',
  'timeline_pick', 'timeline_picker_open',
  // v4 preview build
  'home_view', 'first_cta_click', 'explore_open', 'more_options_open',
  // v5 preview build
  'plan_sheet_open', 'plan_change',
  // v6 preview build
  'module_toggle', 'plan_saved', 'plan_add', 'plan_remove', 'info_open',
  // v7
  'stop_booked', 'trip_details', 'korean_card', 'lang_switch'
]);

// event -> which of its dimensions get a breakdown counter
const BREAKDOWN_DIMS = {
  home_view: ['ref', 'utm_source', 'utm_campaign', 'path'],
  first_cta_click: ['hood', 'kind'],
  page_view: ['ref', 'utm_source', 'utm_campaign', 'path'],
  quiz_start: ['hood'],
  quiz_step: ['step'],
  plan_built: ['hood', 'duration', 'budget', 'pace', 'comfort', 'course'],
  plan_sheet_open: ['hood', 'duration'],
  plan_change: ['kind', 'hood', 'duration'],
  kit_unlocked: ['via'],
  dm_copied: ['kind', 'cat', 'name', 'hood'],
  explore_open: ['hood'],
  more_options_open: ['filter'],
  timeline_pick: ['hood', 'cat', 'name', 'kind'],
  timeline_picker_open: ['hood', 'cat'],
  module_toggle: ['hood', 'cat', 'kind'],
  plan_saved: ['hood', 'kind', 'services'],
  plan_add: ['hood', 'cat', 'name', 'kind'],
  plan_remove: ['hood', 'cat', 'name'],
  info_open: ['kind'],
  stop_booked: ['kind', 'hood', 'cat', 'name'],
  trip_details: ['kind'],
  korean_card: ['kind'],
  lang_switch: ['lang'],
  salon_link_clicked: ['kind', 'name'],
  map_clicked: ['kind', 'name'],
  driver_card_opened: ['name', 'hood'],
  share_link_copied: ['hood'],
  card_opened: ['cat', 'card'],
  // Karrot preview build
  shop_click: ['kind', 'name', 'cat', 'hood'],
  dm_copy: ['kind', 'name', 'cat', 'hood'],
  hood_select: ['hood'],
  view_switch: ['kind'],
  haetae_prompt: ['kind'],
  shop_view: ['hood']
};

function kstDay(ms) {
  return new Date(ms + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

function addDays(day, n) {
  const d = new Date(day + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function bump(obj, key) {
  if (key == null || key === '') return;
  obj[key] = (obj[key] || 0) + 1;
}

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow'
    }
  });
}

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return json({ ok: false, error: 'method_not_allowed' }, 405);
  }
  const kv = env && env.GDS_KV;
  if (!kv) return json({ ok: false, error: 'kv_binding_missing' }, 503);

  const url = new URL(request.url);
  const today = kstDay(Date.now());

  let days = parseInt(url.searchParams.get('days') || '7', 10);
  if (!Number.isFinite(days)) days = 7;
  days = Math.max(1, Math.min(days, 60));

  let startDay = addDays(today, -(days - 1));
  let endDay = today;

  const oneDay = url.searchParams.get('day');
  if (oneDay && /^\d{4}-\d{2}-\d{2}$/.test(oneDay)) {
    startDay = oneDay;
    endDay = oneDay;
  }

  const dayList = [];
  for (let d = startDay; d <= endDay; d = addDays(d, 1)) dayList.push(d);
  if (dayList.length > 60) dayList.splice(0, dayList.length - 60);

  const totals = {};
  const byDay = {};
  const breakdowns = {};
  const ttfValues = [];
  let qaEvents = 0;

  for (const day of dayList) {
    byDay[day] = {};
    let cursor;
    const keys = [];
    try {
      do {
        const listed = await kv.list({ prefix: 'e:' + day + ':', cursor, limit: 1000 });
        (listed.keys || []).forEach(function (k) { keys.push(k.name); });
        cursor = listed.list_complete ? null : listed.cursor;
      } while (cursor);
    } catch (e) {
      return json({ ok: false, error: 'kv_list_failed', day: day }, 500);
    }

    // read in small batches so one day never floods the subrequest pool
    for (let i = 0; i < keys.length; i += 50) {
      const batch = keys.slice(i, i + 50);
      const values = await Promise.all(batch.map(function (k) { return kv.get(k); }));
      for (const raw of values) {
        if (!raw) continue;
        let rec;
        try { rec = JSON.parse(raw); } catch (e) { continue; }
        const e = rec && rec.e;
        if (!e || typeof e !== 'string') continue;
        if (e.indexOf('qa_') === 0) { qaEvents++; continue; }
        if (!KNOWN_EVENTS.has(e)) continue;

        totals[e] = (totals[e] || 0) + 1;
        byDay[day][e] = (byDay[day][e] || 0) + 1;
        if (e === 'first_cta_click' && typeof rec.ttf_ms === 'number') ttfValues.push(rec.ttf_ms);

        const dims = BREAKDOWN_DIMS[e] || [];
        for (const dim of dims) {
          const key = e + '.' + dim;
          if (!breakdowns[key]) breakdowns[key] = {};
          const v = rec[dim];
          if (Array.isArray(v)) v.forEach(function (item) { bump(breakdowns[key], String(item)); });
          else bump(breakdowns[key], v == null ? null : String(v));
        }
        if (e === 'plan_built' && Array.isArray(rec.services)) {
          if (!breakdowns['plan_built.services']) breakdowns['plan_built.services'] = {};
          rec.services.forEach(function (s) { bump(breakdowns['plan_built.services'], String(s)); });
        }
      }
    }
  }

  const funnel = {};
  CORE_FUNNEL.forEach(function (e) { funnel[e] = totals[e] || 0; });

  function ratio(a, b) { return b > 0 ? Math.round((a / b) * 10000) / 10000 : 0; }
  ttfValues.sort(function (a, b) { return a - b; });
  const medianTtf = ttfValues.length
    ? (ttfValues.length % 2 ? ttfValues[(ttfValues.length - 1) / 2] : Math.round((ttfValues[ttfValues.length / 2 - 1] + ttfValues[ttfValues.length / 2]) / 2))
    : null;
  const v4 = {
    conv_first_cta: ratio(totals.first_cta_click || 0, totals.home_view || 0),
    conv_plan: ratio(totals.plan_built || 0, totals.first_cta_click || 0),
    conv_dm: ratio(totals.dm_copied || 0, totals.plan_built || 0),
    dm_ready_day: ratio(totals.dm_copied || 0, totals.home_view || 0),
    median_ttf_ms: medianTtf
  };

  const body = {
    ok: true,
    generated_at: new Date().toISOString(),
    timezone: 'Asia/Seoul',
    range: { from: dayList[0], to: dayList[dayList.length - 1], days: dayList.length },
    qa_events: qaEvents,
    funnel: funnel,
    v4: v4,
    totals: totals,
    by_day: byDay,
    breakdowns: breakdowns
  };

  if (request.method === 'HEAD') return new Response(null, { status: 200, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' } });
  return json(body, 200);
}
