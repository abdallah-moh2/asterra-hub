/* Asterra — site analytics tracker (anonymous, no cookies, no personal data)
   Sends events to Supabase table site_events and shares live presence. */
(function () {
  'use strict';
  var URL_ = 'https://rgcracfaodvtpjabgukd.supabase.co';
  var KEY = 'sb_publishable_CZt6aY7QEBMBVLM3kltc7A_xZc-4OSY';
  var ls = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  var ss = function (k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } };

  // Team visits are excluded: ?notrack=1 (or opening the dashboard) marks this browser. ?track=1 undoes it.
  var qs = new URLSearchParams(location.search);
  if (qs.get('notrack') === '1') ls('ast-notrack', '1');
  if (qs.get('track') === '1') ls('ast-notrack', '0');
  if (ls('ast-notrack') === '1' || navigator.webdriver) return;

  var rid = function () { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); };
  var vid = ls('ast-vid'), newv = !vid;
  if (!vid) { vid = rid(); ls('ast-vid', vid); }
  var sid = ss('ast-sid');
  if (!sid) { sid = rid(); ss('ast-sid', sid); }

  var ua = navigator.userAgent || '';
  var w = Math.min(screen.width || innerWidth, innerWidth || 9999);
  var device = /iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) ? 'tablet' : (/Mobi|iPhone|Android/i.test(ua) || w < 700) ? 'mobile' : 'desktop';

  var refHost = '';
  try { refHost = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; } catch (e) {}
  if (refHost === location.hostname) refHost = '';
  var utm = (qs.get('utm_source') || '').toLowerCase().slice(0, 40);
  var src = (function () {
    var s = utm + ' ' + refHost;
    if (/instagram|^ig\b/.test(s) || /Instagram/.test(ua)) return 'instagram';
    if (/facebook|fb\.|^fb\b|messenger/.test(s) || /FBAN|FBAV|FB_IAB/.test(ua)) return 'facebook';
    if (/whatsapp|wa\.me/.test(s)) return 'whatsapp';
    if (/tiktok/.test(s) || /musical_ly|TikTok/i.test(ua)) return 'tiktok';
    if (/linkedin|lnkd/.test(s)) return 'linkedin';
    if (/behance/.test(s)) return 'behance';
    if (/google/.test(s)) return 'google';
    if (/bing|yahoo|duckduckgo|yandex/.test(s)) return 'search';
    if (/t\.co|twitter|x\.com/.test(s)) return 'x';
    if (utm) return utm.slice(0, 20);
    return refHost ? 'other' : 'direct';
  })();
  var tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  var lang = function () { return (document.documentElement.lang || 'en').slice(0, 2); };
  var base = { vid: vid, sid: sid, path: location.pathname.slice(0, 200), src: src, device: device, tz: tz.slice(0, 60) };

  var queue = [], timer = null;
  function flush(keep) {
    if (!queue.length) return;
    var rows = queue.splice(0, 30);
    try {
      fetch(URL_ + '/rest/v1/site_events', {
        method: 'POST', keepalive: !!keep,
        headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify(rows)
      }).catch(function () {});
    } catch (e) {}
    if (queue.length) flush(keep);
  }
  function send(ev, target, label, extra) {
    var r = { ev: ev, lang: lang() };
    for (var k in base) r[k] = base[k];
    if (target) r.target = String(target).slice(0, 80);
    if (label) r.label = String(label).replace(/\s+/g, ' ').trim().slice(0, 120);
    if (extra) for (var x in extra) r[x] = extra[x];
    queue.push(r);
    clearTimeout(timer); timer = setTimeout(flush, ev === 'view' ? 0 : 1500);
  }

  // ---- page view
  send('view', null, document.title, { ref: refHost.slice(0, 120) || null, newv: newv });

  // ---- live presence (Supabase Realtime) — loaded after the page is idle
  var live = null, here = 'top';
  function presence() {
    var s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/dist/umd/supabase.js';
    s.async = true;
    s.onload = function () {
      try {
        var sb = window.supabase.createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'ast-track' } });
        live = sb.channel('asterra-live', { config: { presence: { key: sid } } });
        live.subscribe(function (st) { if (st === 'SUBSCRIBED') track(); });
      } catch (e) {}
    };
    document.head.appendChild(s);
  }
  var since = Date.now();
  function track() {
    if (!live) return;
    try { live.track({ sid: sid, sec: here, dev: device, src: src, lang: lang(), tz: tz, newv: newv, t: since }); } catch (e) {}
  }
  (window.requestIdleCallback || function (f) { setTimeout(f, 1200); })(presence, { timeout: 4000 });

  // ---- sections seen (once each per page view)
  var seen = {};
  var secs = Array.prototype.slice.call(document.querySelectorAll('section[id], footer[id]'));
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var id = e.target.id;
        if (here !== id) { here = id; track(); }
        if (!seen[id]) { seen[id] = 1; send('section', id); }
      });
    }, { threshold: 0, rootMargin: '-45% 0px -45% 0px' });
    secs.forEach(function (s) { io.observe(s); });
  }

  // ---- scroll depth 25/50/75/100
  var maxDepth = 0, marks = { 25: 0, 50: 0, 75: 0, 100: 0 };
  function onScroll() {
    var h = document.documentElement.scrollHeight - innerHeight;
    var d = h > 0 ? Math.min(100, Math.round(scrollY / h * 100)) : 100;
    if (d > maxDepth) maxDepth = d;
    [25, 50, 75, 100].forEach(function (m) { if (d >= m - 2 && !marks[m]) { marks[m] = 1; send('scroll', String(m)); } });
  }
  addEventListener('scroll', function () { if (!onScroll.t) onScroll.t = setTimeout(function () { onScroll.t = 0; onScroll(); }, 250); }, { passive: true });

  // ---- clicks
  function sectionOf(el) { var s = el.closest('section[id], header, footer'); return s ? (s.id || s.tagName.toLowerCase()) : ''; }
  document.addEventListener('click', function (e) {
    var el = e.target.closest('a, button, summary');
    if (!el) return;
    var href = el.getAttribute('href') || '';
    var where = sectionOf(el);
    if (el.classList.contains('wk')) {
      var m = href.match(/gallery\/\d+\/([^/?#]+)/);
      var slug = m ? m[1] : href;
      return send('work', slug, (el.querySelector('.wk-t') || el).textContent || slug);
    }
    var kind = /wa\.me|whatsapp/.test(href) ? 'whatsapp' : /^mailto:/.test(href) ? 'email' : /^tel:/.test(href) ? 'phone'
      : /instagram\.com/.test(href) ? 'instagram' : /behance\.net/.test(href) ? 'behance' : /facebook\.com/.test(href) ? 'facebook' : /tiktok\.com/.test(href) ? 'tiktok' : '';
    if (kind) return send('cta', kind, where);
    if (href.charAt(0) === '#' && href.length > 1) return send('nav', href.slice(1), where);
    if (el.tagName === 'SUMMARY') { var d = el.parentNode; if (d && !d.open) send('faq', (el.getAttribute('data-i18n') || ''), el.textContent); return; }
    if (el.id === 'langBtn') return setTimeout(function () { send('ui', 'lang-' + lang()); track(); }, 50);
    if (el.id === 'themeBtn') return send('ui', 'theme');
    if (el.id === 'menuBtn') return send('ui', 'menu');
  }, true);

  // ---- engaged time (only while the tab is visible) + leave
  var active = 0, last = Date.now(), left = false;
  function tick() { if (document.visibilityState === 'visible') active += Date.now() - last; last = Date.now(); }
  document.addEventListener('visibilitychange', function () {
    tick();
    if (document.visibilityState === 'hidden') { bye(); }
    else { left = false; last = Date.now(); }
  });
  function bye() {
    if (left) return; left = true; tick();
    send('leave', here, null, { dur: Math.min(86400, Math.round(active / 1000)), depth: maxDepth });
    clearTimeout(timer); flush(true);
  }
  addEventListener('pagehide', bye);
})();
