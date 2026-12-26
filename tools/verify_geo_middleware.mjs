#!/usr/bin/env node
// Unit checks for functions/_middleware.js (IP country → default language).
// No network: imports the middleware and feeds it synthetic requests, so the
// CF-IPCountry header fallback (which wrangler pages dev / production rarely
// exercise because request.cf.country is always present) is covered too.
//
// Usage: node tools/verify_geo_middleware.mjs

import { onRequest } from '../functions/_middleware.js';

const HTML = '<!doctype html>\n<html lang="en" data-geo-lang="en" data-geo-country="" data-analytics-endpoint="/api/track">\n<head></head><body></body></html>';

let fails = 0;
function check(cond, label, extra = '') {
  if (cond) console.log('  PASS ' + label);
  else { fails++; console.log('  FAIL ' + label + ' ' + extra); }
}

function makeRequest(url, { method = 'GET', cfCountry, headers = {} } = {}) {
  const req = new Request('https://glowdayseoul.pages.dev' + url, { method, headers });
  Object.defineProperty(req, 'cf', { value: cfCountry === undefined ? undefined : { country: cfCountry } });
  return req;
}

async function run(url, opts = {}, nextResponse) {
  let nextCalled = 0;
  const response = nextResponse || new Response(HTML, {
    status: 200,
    headers: { 'content-type': 'text/html; charset=utf-8', 'etag': 'W/"abc"', 'content-length': String(HTML.length) }
  });
  const out = await onRequest({ request: makeRequest(url, opts), next: async () => { nextCalled++; return response.clone(); } });
  return { out, nextCalled, text: await out.text() };
}

function attrs(html) {
  const tag = (html.match(/<html\b[^>]*>/) || [''])[0];
  return {
    tag,
    lang: (tag.match(/data-geo-lang="([^"]*)"/) || [])[1],
    country: (tag.match(/data-geo-country="([^"]*)"/) || [])[1],
    count: (tag.match(/data-geo-lang=/g) || []).length
  };
}

console.log('1. request.cf.country → data-geo-lang');
const mapping = { KR: 'ko', JP: 'ja', CN: 'zh', TW: 'zh', HK: 'zh', MO: 'zh', US: 'en', GB: 'en', DE: 'en', XX: 'en' };
for (const [cc, lang] of Object.entries(mapping)) {
  const r = await run('/', { cfCountry: cc });
  const a = attrs(r.text);
  check(a.lang === lang && a.country === cc && a.count === 1 && r.text.includes('data-analytics-endpoint="/api/track"'),
    `cf ${cc} → ${lang}`, a.tag);
}

console.log('2. no country / non-country codes → en');
{
  const r = await run('/', { cfCountry: undefined });
  const a = attrs(r.text);
  check(a.lang === 'en' && a.country === '' && a.count === 1 && r.text.includes('data-analytics-endpoint="/api/track"'), 'unknown → en', a.tag);
  const t1 = await run('/', { cfCountry: 'T1' });
  check(attrs(t1.text).lang === 'en' && attrs(t1.text).country === '', 'Tor code T1 (not ISO alpha-2) → en', attrs(t1.text).tag);
}

console.log('3. CF-IPCountry header fallback');
for (const [cc, lang] of [['KR', 'ko'], ['JP', 'ja'], ['TW', 'zh'], ['US', 'en']]) {
  const r = await run('/', { cfCountry: undefined, headers: { 'CF-IPCountry': cc } });
  const a = attrs(r.text);
  check(a.lang === lang && a.country === cc, `header ${cc} → ${lang}`, a.tag);
}
{
  const r = await run('/', { cfCountry: 'US', headers: { 'CF-IPCountry': 'KR' } });
  const a = attrs(r.text);
  check(a.lang === 'en' && a.country === 'US', 'request.cf.country wins over a spoofed CF-IPCountry header', a.tag);
}

console.log('4. ?geo= verification override');
{
  const r = await run('/?geo=JP', { cfCountry: 'KR' });
  check(attrs(r.text).lang === 'ja' && attrs(r.text).country === 'JP', '?geo=JP overrides cf KR', attrs(r.text).tag);
  const r2 = await run('/?geo=kr', { cfCountry: undefined });
  check(attrs(r2.text).lang === 'ko' && attrs(r2.text).country === 'KR', '?geo is case-insensitive', attrs(r2.text).tag);
  const r3 = await run('/?geo=J', { cfCountry: 'KR' });
  check(attrs(r3.text).lang === 'ko', 'malformed ?geo ignored → cf KR', attrs(r3.text).tag);
  const r4 = await run('/?geo=KRX', { cfCountry: 'US' });
  check(attrs(r4.text).lang === 'en', 'malformed ?geo (3 letters) ignored → cf US', attrs(r4.text).tag);
}

console.log('5. response headers');
{
  const r = await run('/', { cfCountry: 'JP' });
  const h = r.out.headers;
  check(r.out.status === 200, 'status 200');
  check(h.get('cache-control') === 'private, max-age=0, must-revalidate', 'cache-control is private (country-labelled HTML not shared)', h.get('cache-control'));
  check(h.get('etag') === null, 'etag dropped (body changed)', String(h.get('etag')));
  check(h.get('content-length') === null, 'content-length dropped', String(h.get('content-length')));
  check((h.get('vary') || '').includes('CF-IPCountry'), 'Vary: CF-IPCountry', h.get('vary'));
  check((h.get('content-type') || '').includes('text/html'), 'content-type kept', h.get('content-type'));
}

console.log('6. everything else passes through untouched');
{
  const api = await run('/api/shops', { cfCountry: 'KR' }, new Response('{"ok":true}', { status: 200, headers: { 'content-type': 'application/json' } }));
  check(api.text === '{"ok":true}' && api.nextCalled === 1, '/api/shops untouched');
  const guides = await run('/guides/', { cfCountry: 'KR' }, new Response('<html lang="en"><body>guide</body></html>', { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } }));
  check(guides.text === '<html lang="en"><body>guide</body></html>', '/guides/ untouched');
  const post = await run('/', { cfCountry: 'KR', method: 'POST' }, new Response(HTML, { status: 200, headers: { 'content-type': 'text/html' } }));
  check(post.text === HTML, 'POST / untouched');
  const css = await run('/', { cfCountry: 'KR' }, new Response('body{}', { status: 200, headers: { 'content-type': 'text/css' } }));
  check(css.text === 'body{}', 'non-HTML response untouched');
  const err = await run('/', { cfCountry: 'KR' }, new Response('nope', { status: 404, headers: { 'content-type': 'text/html' } }));
  check(err.text === 'nope', 'non-200 untouched');
  const idx = await run('/index.html', { cfCountry: 'KR' });
  check(attrs(idx.text).lang === 'ko', '/index.html stamped too', attrs(idx.text).tag);
  const asset = await run('/app.js', { cfCountry: 'KR' }, new Response('//js', { status: 200, headers: { 'content-type': 'text/javascript' } }));
  check(asset.text === '//js', '/app.js untouched');
  const data = await run('/data.js', { cfCountry: 'KR' }, new Response('//js', { status: 200, headers: { 'content-type': 'text/javascript' } }));
  check(data.text === '//js', '/data.js untouched');
}

console.log();
if (fails) { console.log('FAILED ' + fails); process.exit(1); }
console.log('ALL MIDDLEWARE UNIT CHECKS PASSED');
