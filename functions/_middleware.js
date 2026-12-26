/* Glow Day Seoul — IP country → default UI language (Cloudflare Pages middleware)
 *
 * Runs in front of every request; only the planner shell (GET / or
 * /index.html) is rewritten. API, guides and assets pass straight through.
 *
 * Country of the connection (Cloudflare request.cf.country, ISO 3166-1 alpha-2):
 *   KR              → ko
 *   JP              → ja
 *   CN TW HK MO     → zh
 *   anything else / unknown → en
 *
 * The middleware only labels the response: it stamps data-geo-lang and
 * data-geo-country on <html>. The page's inline bootstrap (index.html <head>)
 * then applies the priority order in the browser before first paint —
 *   1. ?lang=ko|en|zh|ja        explicit link
 *   2. localStorage gds.lang    the visitor's own pick in the language switcher
 *   3. data-geo-lang            this IP-country default (never saved to localStorage,
 *                               so the default can follow the visitor when they travel)
 *   4. en
 * — so a manual choice is never overwritten.
 *
 * ?geo=JP is a verification override for the country lookup: it changes only
 * which default language this one response suggests (a visitor can already
 * pick any language by hand) and stores nothing.
 */

const LANG_BY_COUNTRY = { KR: 'ko', JP: 'ja', CN: 'zh', TW: 'zh', HK: 'zh', MO: 'zh' };

function countryCode(request, url) {
  const q = (url.searchParams.get('geo') || '').trim().toUpperCase();
  if (/^[A-Z]{2}$/.test(q)) return q;
  const cf = request.cf && typeof request.cf.country === 'string' ? request.cf.country.toUpperCase() : '';
  if (/^[A-Z]{2}$/.test(cf)) return cf;
  const h = (request.headers.get('CF-IPCountry') || '').trim().toUpperCase();
  if (/^[A-Z]{2}$/.test(h)) return h;
  return '';
}

function langFor(country) {
  return LANG_BY_COUNTRY[country] || 'en';
}

function stampHtml(html, lang, country) {
  return html.replace(/<html\b[^>]*>/i, function (tag) {
    const cleaned = tag
      .replace(/\sdata-geo-lang\s*=\s*"[^"]*"/i, '')
      .replace(/\sdata-geo-country\s*=\s*"[^"]*"/i, '');
    return cleaned.replace(/>$/, ' data-geo-lang="' + lang + '" data-geo-country="' + country + '">');
  });
}

export async function onRequest(context) {
  const { request, next } = context;
  const url = new URL(request.url);
  if (request.method !== 'GET') return next();
  if (url.pathname !== '/' && url.pathname !== '/index.html') return next();

  const response = await next();
  const type = response.headers.get('content-type') || '';
  if (response.status !== 200 || type.indexOf('text/html') === -1) return response;

  const country = countryCode(request, url);
  const lang = langFor(country);
  const body = stampHtml(await response.text(), lang, country);

  const headers = new Headers(response.headers);
  // the body changed: drop validators/size of the original asset, and keep
  // this country-labelled HTML from being shared across visitors by a cache
  headers.delete('content-length');
  headers.delete('etag');
  headers.set('cache-control', 'private, max-age=0, must-revalidate');
  headers.append('vary', 'CF-IPCountry');

  return new Response(body, { status: 200, headers });
}
