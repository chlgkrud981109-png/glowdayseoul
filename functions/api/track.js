/* Glow Day Seoul — funnel event collector (Cloudflare Pages Function)
   Route: POST /api/track

   One KV entry per event, append-only, so nothing is lost to concurrent
   read-modify-write on a shared counter:

     key   e:<KST YYYY-MM-DD>:<base36 timestamp>:<4 random chars>
     value {"e":"plan_built","hood":"seongsu",...}

   Nothing personal is stored: no IP, no cookie, no email, no user agent.
   Only whitelisted event names and short dimension values below are kept.
   /api/stats aggregates the entries back into daily counters.
*/

const EVENTS = new Set([
  'page_view', 'quiz_start', 'quiz_step', 'plan_built', 'kit_unlocked',
  'dm_copied', 'dm_clicked', 'salon_link_clicked', 'map_clicked',
  'driver_card_opened', 'share_link_copied', 'plan_copied', 'card_opened',
  'plan_from_url', 'restart',
  // Karrot preview build: catalog, Haetae chat, neighbourhood / view switches
  'shop_click', 'dm_copy', 'hood_select', 'view_switch', 'search_used',
  'haetae_open', 'haetae_prompt', 'shop_view',
  'timeline_pick', 'timeline_picker_open',
  // v4 preview build: 3-tap funnel + Explore
  'home_view', 'first_cta_click', 'explore_open', 'more_options_open',
  // v5 preview build: Discover-first plan sheet
  'plan_sheet_open', 'plan_change',
  // v6 preview build: 4-tab modular route builder
  'module_toggle', 'plan_saved', 'plan_add', 'plan_remove', 'info_open',
  // v7: booking progress, trip details, Korean cards, language
  'stop_booked', 'trip_details', 'korean_card', 'lang_switch',
  // smoke-test probe: stored, but /api/stats ignores any event starting "qa_"
  'qa_check'
]);

const ENUMS = {
  hood: ['seongsu', 'hongdae', 'myeongdong', 'gangnam', 'all', 'apgujeong', 'sinsa', 'yeonnam', 'hannam', 'jamsil', 'euljiro'],
  cat: ['color', 'headspa', 'nails', 'makeup', 'photo', 'oliveyoung'],
  budget: ['u100', 'b200', 'b350', 'plus'],
  pace: ['slow', 'balanced', 'packed'],
  comfort: ['none', 'little', 'comfortable'],
  duration: ['2-3h', 'half', 'full'],
  via: ['email', 'other']
};

const TEXT_MAX = {
  lang: 8,
  name: 48,
  kind: 24,
  course: 40,
  utm_source: 48,
  utm_medium: 48,
  utm_campaign: 48,
  ref: 60,
  path: 60
};

const MAX_BODY = 2048;

function kstDay(ms) {
  return new Date(ms + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

function cleanText(value, max) {
  if (typeof value !== 'string') return null;
  var s = value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
  if (!s) return null;
  return s.slice(0, max);
}

function sanitise(payload) {
  var out = { e: payload.event };
  Object.keys(ENUMS).forEach(function (k) {
    if (ENUMS[k].indexOf(payload[k]) > -1) out[k] = payload[k];
  });
  Object.keys(TEXT_MAX).forEach(function (k) {
    var s = cleanText(payload[k], TEXT_MAX[k]);
    if (s) out[k] = s;
  });
  if (typeof payload.card === 'string' && /^c[1-8]$/.test(payload.card)) out.card = payload.card;
  var step = Number(payload.step);
  if (Number.isFinite(step) && step >= 1 && step <= 4) out.step = Math.floor(step);
  var stops = Number(payload.stops);
  if (Number.isFinite(stops) && stops >= 0 && stops <= 6) out.stops = Math.floor(stops);
  var ttf = Number(payload.ttf_ms);
  if (Number.isFinite(ttf) && ttf >= 0 && ttf <= 600000) out.ttf_ms = Math.floor(ttf);
  if (Array.isArray(payload.services)) {
    var svcs = payload.services.filter(function (c) { return ENUMS.cat.indexOf(c) > -1; }).slice(0, 5);
    if (svcs.length) out.services = svcs;
  }
  // referrer is trimmed to its host by the page; a path never carries a query string
  if (out.path && out.path.charAt(0) !== '/') delete out.path;
  if (out.path && out.path.length > 1) out.path = out.path.slice(0, out.path.indexOf('?') > -1 ? out.path.indexOf('?') : out.path.length);
  return out;
}

function randomId() {
  var alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
  var bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  var s = '';
  for (var i = 0; i < bytes.length; i++) s += alphabet[bytes[i] % alphabet.length];
  return s;
}

export async function onRequest(context) {
  const { request } = context;
  if (request.method === 'OPTIONS') return onRequestOptions();
  if (request.method !== 'POST') {
    return new Response('method not allowed', { status: 405, headers: { 'Allow': 'POST, OPTIONS', 'Cache-Control': 'no-store' } });
  }
  return collect(context);
}

export function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: { 'Allow': 'POST, OPTIONS', 'Cache-Control': 'no-store' }
  });
}

async function collect(context) {
  const { request, env } = context;
  const noContent = new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });

  let text;
  try { text = await request.text(); } catch (e) { return noContent; }
  if (!text || text.length > MAX_BODY) return noContent;

  let payload;
  try { payload = JSON.parse(text); } catch (e) { return new Response('bad request', { status: 400 }); }
  if (!payload || typeof payload !== 'object') return noContent;

  // Automated browsers (our own preflight/live checks) carry qa: true and are not counted.
  if (payload.qa === true) return noContent;

  const event = payload.event;
  if (typeof event !== 'string' || !EVENTS.has(event)) return noContent;

  if (!env || !env.GDS_KV) return noContent;

  try {
    const now = Date.now();
    const day = kstDay(now);
    const key = 'e:' + day + ':' + now.toString(36) + ':' + randomId();
    const value = JSON.stringify(sanitise(payload));
    await env.GDS_KV.put(key, value);
  } catch (e) {
    // Never break the visitor's page for a counter.
  }
  return noContent;
}
