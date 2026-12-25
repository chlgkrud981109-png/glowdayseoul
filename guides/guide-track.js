/* Glow Day Seoul — Traveler Guide page_view beacon.
   Posts one page_view to /api/track (same endpoint app.js uses) with the path,
   referrer host only, and utm_* values already on the URL. No cookies, no
   personal data. Automated browsers (navigator.webdriver) are flagged qa:true
   so our own checks never pollute the funnel stats. */
(function () {
  'use strict';
  if (!/^https?:$/.test(location.protocol)) return;
  var endpoint = document.documentElement.getAttribute('data-analytics-endpoint') || '/api/track';
  var payload = { event: 'page_view', path: location.pathname };
  try {
    if (document.referrer) {
      var host = new URL(document.referrer).hostname;
      if (host && host !== location.hostname) payload.ref = host;
    }
  } catch (e) {}
  try {
    var q = new URLSearchParams(location.search);
    ['utm_source', 'utm_medium', 'utm_campaign'].forEach(function (k) {
      var v = q.get(k);
      if (v) payload[k] = v;
    });
  } catch (e) {}
  if (navigator.webdriver) payload.qa = true;
  try {
    var body = JSON.stringify(payload);
    if (navigator.sendBeacon) {
      navigator.sendBeacon(endpoint, new Blob([body], { type: 'application/json' }));
    } else if (window.fetch) {
      window.fetch(endpoint, {
        method: 'POST', body: body,
        headers: { 'Content-Type': 'application/json' }, keepalive: true
      });
    }
  } catch (e) {}
})();
