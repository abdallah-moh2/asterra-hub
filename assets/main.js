/* Asterra ADV — motion + interactions */
(function () {
  'use strict';
  var d = document, root = d.documentElement, $ = function (s, c) { return (c || d).querySelector(s); }, $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasG = typeof window.gsap !== 'undefined';
  if (hasG && !reduce) root.classList.add('js'); else root.classList.add('no-anim');
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  /* ---------------- NUMBERS (fill in when real figures are ready; empty = hidden) ---------------- */
  var STATS = [
    { n: 50, unit: '+', ar: 'عميل وثقوا فينا في مصر والسعودية', en: 'Clients who trusted us across Egypt & KSA', tag_ar: 'عميل', tag_en: 'CLIENTS' },
    { n: 10, unit: 'M+', ar: 'مشاهدة على المحتوى اللي عملناه', en: 'Views on the content we created', tag_ar: 'مشاهدة', tag_en: 'VIEWS' },
    { n: 10, unit: '+', ar: 'حملة قوية من الفكرة للنتيجة', en: 'Power campaigns, idea to results', tag_ar: 'حملة', tag_en: 'CAMPAIGNS' },
    { n: 5, unit: 'M', ar: 'جنيه إجمالي مبيعات حققناها لعملائنا', en: 'EGP in total sales for our clients', tag_ar: 'جنيه مبيعات', tag_en: 'EGP SALES' }
  ];

  /* ---------------- WORK ---------------- */
  var CDN = 'https://mir-s3-cdn-cf.behance.net/projects/808/', BE = 'https://www.behance.net/gallery/';
  var WORK = [
    { u: '259185661/Vodafone-The-Power-of-Saving', i: '710338259185661.Y3JvcCwxMzgwLDEwODAsMjcwLDA.png', en: 'Vodafone | The Power of Saving', ar: 'Vodafone | قوة التوفير', car: 'حملة إعلانية', cen: 'Ad campaign', big: true },
    { u: '254677301/OREO-CAMPAIGN-Take-The-Day-Take-OREO', i: '0b83c6254677301.Y3JvcCwxNTY0LDEyMjMsMjcsMA.png', en: 'OREO | Take The Day… Take OREO', ar: 'OREO | خد اليوم… خد أوريو', car: 'حملة إعلانية', cen: 'Ad campaign', big: false },
    { u: '248334993/Jusoor-Al-Jazeera-Contracting-Social-Media-Design', i: '60a36f248334993.Y3JvcCwxNzY0LDEzODAsMCww.png', en: 'Jusoor Al-Jazeera Contracting', ar: 'جسور الجزيرة للمقاولات', car: 'سوشيال ميديا · السعودية', cen: 'Social media · KSA', big: false },
    { u: '247576167/SOCIAL-MEDIA-DESIGN-DENTAL-CLINIC', i: 'b183ac247576167.Y3JvcCwxMjc4LDEwMDAsNzIsMA.png', en: 'Dental Clinic', ar: 'عيادة أسنان', car: 'سوشيال ميديا طبي', cen: 'Medical social media', big: false },
    { u: '255986957/Quick-Quote-Marine-Services-Social-Media-Campaign', i: '7efbe4255986957.Y3JvcCw4MDgsNjMyLDAsMA.png', en: 'Quick Quote · Marine Services', ar: 'Quick Quote للخدمات البحرية', car: 'حملة سوشيال ميديا', cen: 'Social media campaign', big: false },
    { u: '253841157/Smart-Lawyer-Legal-SaaS-Brand-Identity', i: 'd52f0d253841157.Y3JvcCw4MDgsNjMyLDAsMA.png', en: 'Smart Lawyer', ar: 'Smart Lawyer', car: 'هوية بصرية', cen: 'Brand identity', big: false },
    { u: '252713199/CACAO-Premium-Chocolate-Branding', i: 'a3109b252713199.Y3JvcCwxOTYzLDE1MzYsNDAzLDA.png', en: 'CACAO | Premium Chocolate', ar: 'CACAO | شوكولاتة فاخرة', car: 'هوية بصرية', cen: 'Brand identity', big: false },
    { u: '253842417/KUBA-E-Commerce-Brand-Guidelines-Visual-Identity', i: 'f327e7253842417.Y3JvcCw4MDgsNjMyLDAsMA.png', en: 'KUBA | E-Commerce Brand', ar: 'KUBA | متجر إلكتروني', car: 'هوية ودليل براند', cen: 'Brand guidelines', big: false },
    { u: '248915053/Top-Logistics-Global-Freight-Branding', i: 'da9dab248915053.Y3JvcCwxMjc4LDEwMDAsNzUsMA.png', en: 'Top Logistics | Global Freight', ar: 'Top Logistics | شحن دولي', car: 'هوية بصرية', cen: 'Brand identity', big: false }
  ];

  /* ---------------- I18N ---------------- */
  var EN = {
    skip: 'Skip to content', brand: 'Asterra ADV', n1: 'Services', n2: 'Work', n3: 'Packages', n4: 'About', n5: 'Contact', n6: 'How we work', n7: 'FAQ', n8: 'Careers',
    h1a: 'The Arab world’s', h1b: 'boldest marketing house', explore: 'Explore',
    about_h: 'Asterra is an independent creative agency <em>building brands that grow.</em>',
    about_p1: 'We work with doctors, clinics and companies across Egypt, Saudi Arabia and the Arab world. We understand how customers choose — and turn that into identity, content and ads that perform.',
    about_p2: 'From idea to shoot to design to ads to measurement: everything under one roof.',
    about_cta: 'Book a 15-minute call →', st_h: 'Numbers that <em>speak for us.</em>',
    svc_h: 'Every service. One house.',
    s1: 'Brand identity & design', s1p: 'Posts, identity and print design that set you apart.',
    s2: 'Reels & video', s2p: 'Fast-paced short video with sound and effects that hold attention.',
    s3: 'Content & scripts', s3p: 'Ideas and scripts that speak your audience’s language.',
    s4: 'Social media management', s4p: 'Planning, publishing and community care, every week.',
    s5: 'Paid ads', s5p: 'Campaigns aimed at the right people — and measured.',
    s6: 'Photo & production', s6p: 'Professional photo and video of your space, team and products.',
    s7: 'Websites & booking', s7p: 'Full websites or appointment systems for clinics and companies.',
    s8: 'Strategy & reporting', s8p: 'A monthly plan with clear goals and results reports.',
    work_h: 'Selected work', work_all: 'See every project on Behance ↗',
    pr_h: 'How we work',
    p1: '15-minute call', p1p: 'We hear your goal and audience and review where you stand.',
    p2: 'Tailored plan', p2p: 'A clear marketing and identity plan built for your business.',
    p3: 'Execution', p3p: 'Design, video, content and ads — on plan.',
    p4: 'Measure & improve', p4p: 'We track the results and tune every month.',
    pk_h: 'Monthly packages', eg: 'Egypt · EGP', sa: 'Saudi · SAR',
    pk_note: 'Monthly prices, paid ad budget not included. Every package is tuned after the intro call.',
    pl1: 'Launch', pl1t: 'To start', pl2: 'Growth', pl2t: 'Most popular', pl3: 'Pro', pl3t: 'For big brands',
    from: 'Starting from', cur_eg: 'EGP / month', cur_sa: 'SAR / month', book: 'Book a call',
    pl1l: ['12 designs a month', '4 reels', '2 pages managed', 'Caption writing', 'Monthly report'],
    pl2l: ['16 designs a month', '8 reels', '1 shoot day', 'Ads management', 'Content plan + report'],
    pl3l: ['24 designs a month', '12 reels', '2 shoot days', 'Advanced ads + tracking', 'Landing page or website'],
    fq_h: 'Questions we hear a lot',
    q1: 'What’s the first step?', a1: 'A 15-minute call on WhatsApp, online or at our office.',
    q2: 'Who do you work with?', a2: 'Doctors, clinics and companies in Egypt, Saudi Arabia and the Arab world.',
    q3: 'Are packages fixed?', a3: 'No — we tailor them to your needs and budget.',
    q4: 'Do you build websites and booking apps?', a4: 'Yes, for clinics and companies.',
    q5: 'How do I reach you?', a5: 'WhatsApp +20 120 466 2668, email, or our Instagram page.',
    cta_h: 'Ready to grow your brand?', cta_wa: 'Book a 15-min call on WhatsApp', cta_mail: 'Email us',
    f1: 'Pages', f2: 'Contact', f3: 'Social', f4: 'We work in', c1: 'Egypt', c2: 'Saudi Arabia', c3: 'The Arab world',
    rights: 'Asterra ADV · <bdi lang="ar">أستيرا أدف</bdi> · ©2026 · All rights reserved'
  };
  var AR = {};
  $$('[data-i18n]').forEach(function (el) { var k = el.getAttribute('data-i18n'); if (!(k in AR)) AR[k] = el.innerHTML; });
  $$('[data-i18n-list]').forEach(function (el) { AR[el.getAttribute('data-i18n-list')] = $$('li', el).map(function (li) { return li.textContent; }); });
  AR.cur_sa = 'ريال / شهر';
  var qLang = (location.search.match(/[?&]lang=(ar|en)/) || [])[1];
  var lang = qLang || (store('ast-lang2') === 'ar' ? 'ar' : 'en');
  var region = 'eg';

  /* ---------------- RIBBONS (one language at a time) ---------------- */
  var RIB = {
    ar: [['هوية بصرية', 'ريلز', 'محتوى', 'سوشيال ميديا'], ['إعلانات ممولة', 'تصوير', 'مواقع', 'استراتيجية']],
    en: [['BRANDING', 'REELS', 'CONTENT', 'SOCIAL MEDIA'], ['PAID ADS', 'PRODUCTION', 'WEBSITES', 'STRATEGY']]
  };
  function buildRibbons() {
    $$('.ribbons .mq-row').forEach(function (row) {
      var words = RIB[lang][+row.dataset.set], one = words.concat(words).map(function (w) { return '<span>' + w + '</span><b>✦</b>'; }).join('');
      var track = '<div class="mq-track' + (lang === 'ar' ? ' ar' : '') + '" dir="' + (lang === 'ar' ? 'rtl' : 'ltr') + '">' + one + '</div>';
      row.innerHTML = track + track + track + track;
      if (row.__tw) row.__tw.kill();
      if (hasG && !reduce) {
        var rev = row.classList.contains('rev');
        row.__tw = gsap.fromTo($$('.mq-track', row), { xPercent: rev ? -100 : 0 }, { xPercent: rev ? 0 : -100, duration: 34, ease: 'none', repeat: -1 });
      }
    });
  }

  /* ---------------- HERO TITLE: split into words ---------------- */
  function heroSplit() {
    $$('.hero-title .ln').forEach(function (ln) {
      ln.innerHTML = ln.textContent.trim().split(/\s+/).map(function (w) { return '<span class="hw"><span>' + w + '</span></span>'; }).join(' ');
    });
  }

  function applyLang(l, animate) {
    lang = l; var T = l === 'en' ? EN : AR;
    root.lang = l; root.dir = l === 'en' ? 'ltr' : 'rtl';
    $$('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n'); if (!(k in T)) return;
      el.innerHTML = T[k]; el.removeAttribute('data-split');
    });
    $$('[data-i18n-list]').forEach(function (el) {
      var arr = T[el.getAttribute('data-i18n-list')]; if (arr) el.innerHTML = arr.map(function (t) { return '<li>' + t + '</li>'; }).join('');
    });
    $('#langBtn').textContent = l === 'en' ? 'ع' : 'EN';
    $('#menuBtn').setAttribute('aria-label', l === 'en' ? 'Menu' : 'القائمة'); $('.skip').textContent = l === 'en' ? 'Skip to content' : 'تخطي للمحتوى';
    $('#langBtn').setAttribute('aria-label', l === 'en' ? 'التبديل للعربية' : 'Switch to English');
    var SEO = l === 'en'
      ? { t: 'Asterra ADV | Marketing & Creative Agency in Egypt & Saudi Arabia', d: 'Asterra ADV (أستيرا أدف) is an independent marketing and creative agency for doctors, clinics and companies in Egypt and Saudi Arabia: branding, reels, content, social media, paid ads and websites.', u: 'https://asterraadv.com/' }
      : { t: 'أستيرا أدف | Asterra ADV — وكالة تسويق وإعلان في مصر والسعودية', d: 'أستيرا أدف (Asterra ADV) وكالة تسويق وإبداع مستقلة للأطباء والعيادات والشركات في مصر والسعودية: هوية بصرية، ريلز، محتوى، إدارة سوشيال ميديا، إعلانات ممولة، تصوير ومواقع.', u: 'https://asterraadv.com/?lang=ar' };
    d.title = SEO.t;
    var md = $('meta[name="description"]'); if (md) md.setAttribute('content', SEO.d);
    var cn = $('link[rel="canonical"]'); if (!cn) { cn = d.createElement('link'); cn.rel = 'canonical'; d.head.appendChild(cn); } cn.href = SEO.u;
    var ou = $('meta[property="og:url"]'); if (ou) ou.setAttribute('content', SEO.u);
    if (animate && history.replaceState) { try { history.replaceState(null, '', (l === 'ar' ? '?lang=ar' : location.pathname) + location.hash); } catch (e) {} }
    heroSplit(); buildRibbons(); renderWork(); renderStats(); setRegion(region, false); placePill();
    store('ast-lang2', l);
    if (animate && hasG && !reduce) {
      splitAll(); $$('.split .w>span').forEach(function (s) { gsap.set(s, { yPercent: 0 }); });
      heroWordsIn(0);
      gsap.fromTo('main, .hdr .nav', { opacity: 0 }, { opacity: 1, duration: .6, ease: 'power2.out' });
      ScrollTrigger.refresh();
    }
  }

  /* ---------------- THEME ---------------- */
  function setTheme(t) {
    root.dataset.theme = t; store('ast-theme', t);
    $('meta[name="theme-color"]').setAttribute('content', t === 'dark' ? '#050B2E' : '#F3F4F8');
    $('#themeBtn').setAttribute('aria-label', t === 'dark' ? (lang === 'en' ? 'Switch to light mode' : 'الوضع الصباحي') : (lang === 'en' ? 'Switch to dark mode' : 'الوضع الليلي'));
  }
  setTheme(root.dataset.theme === 'light' ? 'light' : 'dark');
  $('#themeBtn').addEventListener('click', function (e) {
    var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    if (d.startViewTransition && !reduce) {
      var r = e.currentTarget.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      var end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      var vt = d.startViewTransition(function () { setTheme(next); });
      vt.ready.then(function () {
        d.documentElement.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + end + 'px at ' + x + 'px ' + y + 'px)'] },
          { duration: 750, easing: 'cubic-bezier(.22,1,.36,1)', pseudoElement: '::view-transition-new(root)' });
      }).catch(function () {});
    } else setTheme(next);
  });
  $('#langBtn').addEventListener('click', function () { applyLang(lang === 'en' ? 'ar' : 'en', true); });

  /* ---------------- MENU ---------------- */
  function menu(open) {
    root.classList.toggle('menu-open', open);
    $('#menuBtn').setAttribute('aria-expanded', open); $('#menu').setAttribute('aria-hidden', !open);
    if (window.__lenis) open ? __lenis.stop() : __lenis.start();
  }
  $('#menuBtn').addEventListener('click', function () { menu(!root.classList.contains('menu-open')); });
  $$('#menu a').forEach(function (a) { a.addEventListener('click', function () { menu(false); }); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') menu(false); });

  /* ---------------- WORK GRID + LIGHTBOX ---------------- */
  function renderWork() {
    $('#workGrid').innerHTML = WORK.map(function (w, n) {
      var t = lang === 'en' ? w.en : w.ar, c = lang === 'en' ? w.cen : w.car;
      return '<a class="wk' + (w.big ? ' big' : '') + '" href="' + BE + w.u + '" target="_blank" rel="noopener" aria-label="' + t + ' — Behance">' +
        '<img loading="lazy" referrerpolicy="no-referrer" src="' + CDN + w.i + '" alt="' + t + '" onerror="this.onerror=null;this.src=this.src.replace(\'/808/\',\'/404/\')">' +
        '<span class="wk-n" dir="ltr">' + String(n + 1).padStart(2, '0') + '</span><span class="wk-go" aria-hidden="true">↗</span>' +
        '<span class="wk-cap"><span class="wk-cat">' + c + '</span><span class="wk-t">' + t + '</span></span></a>';
    }).join('');
    if (hasG && !reduce && window.ScrollTrigger) workMotion();
  }

  /* ---------------- STATS ---------------- */
  function renderStats() {
    $('#statsGrid').innerHTML = STATS.map(function (x, i) {
      var digits = String(x.n).split('').map(function (dg) {
        var col = ''; for (var r = 0; r < 3; r++) for (var k = 0; k < 10; k++) col += '<i>' + k + '</i>';
        return '<span class="od" data-d="' + dg + '"><span class="od-in">' + col + '</span><span class="od-final">' + dg + '</span></span>';
      }).join('');
      return '<article class="st-card"><span class="st-glow" aria-hidden="true"></span>' +
        '<span class="st-idx" dir="ltr">0' + (i + 1) + ' / ' + (lang === 'en' ? x.tag_en : x.tag_ar) + '</span>' +
        '<div class="st-num" dir="ltr" aria-label="' + x.n + x.unit + '">' + digits + '<span class="st-unit">' + x.unit + '</span></div>' +
        '<span class="st-bar" aria-hidden="true"></span><p>' + (lang === 'en' ? x.en : x.ar) + '</p></article>';
    }).join('');
    if (hasG && !reduce && window.ScrollTrigger && root.classList.contains('js-ready')) statsMotion(true);
  }

  /* ---------------- PRICING ---------------- */
  var fmt = function (n) { return Math.round(n).toLocaleString('en-US'); };
  function placePill() {
    var seg = $('.seg'), on = $('.seg button.on'); if (!seg || !on) return;
    var p = $('.pill', seg); if (!p) { p = d.createElement('i'); p.className = 'pill'; seg.insertBefore(p, seg.firstChild); }
    p.style.left = on.offsetLeft + 'px'; p.style.width = on.offsetWidth + 'px';
  }
  function setRegion(r, animate) {
    region = r;
    $$('.seg button').forEach(function (b) { b.classList.toggle('on', b.dataset.region === r); b.setAttribute('aria-pressed', b.dataset.region === r); });
    $$('.plan .cur').forEach(function (c) { c.textContent = (lang === 'en' ? EN : AR)[r === 'eg' ? 'cur_eg' : 'cur_sa']; });
    $$('.plan .num').forEach(function (b) {
      var to = +b.dataset[r];
      if (animate && hasG && !reduce) {
        var from = +(b.textContent.replace(/,/g, '')) || 0, o = { v: from };
        gsap.to(o, { v: to, duration: 1, ease: 'power3.out', onUpdate: function () { b.textContent = fmt(o.v); } });
        gsap.fromTo(b, { y: 14, opacity: .3 }, { y: 0, opacity: 1, duration: .6, ease: 'expo.out' });
      } else b.textContent = fmt(to);
    });
    placePill();
  }
  $$('.seg button').forEach(function (b) { b.addEventListener('click', function () { setRegion(b.dataset.region, true); }); });
  window.addEventListener('resize', placePill);

  /* ---------------- FAQ: one open at a time ---------------- */
  $$('.faq details').forEach(function (dt) {
    dt.addEventListener('toggle', function () { if (dt.open) $$('.faq details').forEach(function (o) { if (o !== dt) o.open = false; }); if (window.ScrollTrigger) ScrollTrigger.refresh(); });
  });

  /* ---------------- HEADER ---------------- */
  var lastY = 0, hdr = $('#hdr');
  function onScroll(y) {
    hdr.classList.toggle('solid', y > 60);
    hdr.classList.toggle('hide', y > lastY && y > innerHeight * .9 && !root.classList.contains('menu-open'));
    lastY = y;
  }
  window.addEventListener('scroll', function () { onScroll(window.scrollY); }, { passive: true });

  applyLang(lang, false);

  if (!hasG || reduce) { var i = $('#intro'); if (i) i.remove(); return; }

  /* ================= MOTION ================= */
  gsap.registerPlugin(ScrollTrigger);

  // smooth scroll
  if (window.Lenis) {
    var lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); }); gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) { var id = a.getAttribute('href'); if (id.length < 2) return; var t = $(id); if (!t) return; e.preventDefault(); lenis.scrollTo(t, { offset: id === '#top' ? 0 : -70, duration: 1.6 }); });
    });
  }

  // split text into words (keeps <em>)
  function splitAll() {
    $$('.split').forEach(function (el) {
      if (el.getAttribute('data-split')) return; el.setAttribute('data-split', '1');
      (function walk(node) {
        Array.prototype.slice.call(node.childNodes).forEach(function (n) {
          if (n.nodeType === 3) {
            var frag = d.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach(function (p) {
              if (!p) return; if (/^\s+$/.test(p)) { frag.appendChild(d.createTextNode(' ')); return; }
              var w = d.createElement('span'); w.className = 'w'; var i = d.createElement('span'); i.textContent = p; w.appendChild(i); frag.appendChild(w);
            });
            n.parentNode.replaceChild(frag, n);
          } else if (n.nodeType === 1 && !n.classList.contains('w')) walk(n);
        });
      })(el);
    });
  }
  splitAll();

  // cursor
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
    root.classList.add('has-cursor');
    var cur = $('.cursor'), dot = $('.c-dot'), ring = $('.c-ring');
    var qx = gsap.quickTo(ring, 'x', { duration: .45, ease: 'power3' }), qy = gsap.quickTo(ring, 'y', { duration: .45, ease: 'power3' });
    window.addEventListener('mousemove', function (e) { cur.classList.add('on'); gsap.set(dot, { x: e.clientX, y: e.clientY }); qx(e.clientX); qy(e.clientY); });
    d.documentElement.addEventListener('mouseleave', function () { cur.classList.remove('on'); });
    d.addEventListener('mouseover', function (e) { cur.classList.toggle('big', !!e.target.closest('a,button,.wk,summary,.svc-list li')); });
    // magnetic buttons
    $$('.mag, .tbtn, .lbtn, .hero-explore').forEach(function (b) {
      b.addEventListener('mousemove', function (e) { var r = b.getBoundingClientRect(); gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * .3, y: (e.clientY - r.top - r.height / 2) * .4, duration: .5, ease: 'power3' }); });
      b.addEventListener('mouseleave', function () { gsap.to(b, { x: 0, y: 0, duration: .8, ease: 'elastic.out(1,.4)' }); });
    });
  }

  // ---------- INTRO + HERO ----------
  var heroImg = $('.hero-img');
  function heroWordsIn(delay) {
    var ws = $$('.hero-title .hw>span');
    gsap.killTweensOf(ws);
    gsap.fromTo(ws, { yPercent: 120, rotateX: -85, opacity: 0, filter: 'blur(10px)', transformOrigin: '50% 100%' },
      { yPercent: 0, rotateX: 0, opacity: 1, filter: 'blur(0px)', duration: 1.2, stagger: .07, ease: 'expo.out', delay: delay || 0 });
    gsap.fromTo('.hero-title .ln2', { '--u': 0 }, { '--u': 1, duration: 1.2, ease: 'expo.inOut', delay: (delay || 0) + .5 });
  }
  gsap.set('.hero-title .hw>span', { yPercent: 120, opacity: 0 });
  gsap.set(['.hero-kicker', '.hero-sub', '.hero-explore'], { opacity: 0, y: 24 });
  gsap.set('.hdr', { yPercent: -120 });
  gsap.set(heroImg, { scale: 1.35 });

  var seen = store('ast-intro-seen');
  var tl = gsap.timeline({ defaults: { ease: 'expo.inOut' } });
  var intro = $('#intro');
  if (intro) {
    var bar = $('.i-bar'), circ = $('.i-circle'), line = $('.i-line');
    var len = line.getTotalLength ? line.getTotalLength() : 340;
    gsap.set(line, { strokeDasharray: len, strokeDashoffset: len });
    gsap.set(circ, { scale: 0, transformOrigin: '50% 50%' });
    gsap.set(bar, { scaleY: 0, transformOrigin: '50% 100%' });
    gsap.set(['.i-tri1', '.i-tri2'], { scale: 0, transformOrigin: '50% 80%' });
    gsap.set('.intro-word span', { opacity: 0, y: 20 });
    var k = seen ? .55 : 1; tl.timeScale(1 / k);
    tl.to(line, { strokeDashoffset: 0, duration: .6, ease: 'power2.inOut' })
      .to(line, { opacity: 0, duration: .2 }, '-=.05')
      .to(circ, { scale: 1, duration: .55, ease: 'back.out(1.8)' }, '-=.1')
      .to(bar, { scaleY: 1, duration: .6, ease: 'expo.out' }, '-=.3')
      .to(['.i-tri1', '.i-tri2'], { scale: 1, duration: .5, stagger: .1, ease: 'back.out(2.4)' }, '-=.25')
      .to('.intro-word span', { opacity: 1, y: 0, duration: .5, stagger: .035, ease: 'power3.out' }, '-=.35')
      .to('.intro-stage', { scale: .82, opacity: 0, duration: .55, ease: 'power3.in' }, '+=.3')
      .to('#intro .intro-bar.top', { yPercent: -100, duration: 1.1 }, '-=.1')
      .to('#intro .intro-bar.bottom', { yPercent: 100, duration: 1.1 }, '<')
      .set(intro, { background: 'transparent' }, '<')
      .to(heroImg, { scale: 1.08, duration: 2.2, ease: 'expo.out' }, '<');
    tl.add(function () { intro.remove(); store('ast-intro-seen', '1'); }, '-=1.2');
  } else tl.to(heroImg, { scale: 1.08, duration: 1.8, ease: 'expo.out' });
  tl.to('.hdr', { yPercent: 0, duration: 1, ease: 'expo.out' }, '-=1.6')
    .to('.hero-kicker', { opacity: 1, y: 0, duration: .9, ease: 'expo.out' }, '-=1.4')
    .add(function () { heroWordsIn(0); }, '-=1.3')
    .to(['.hero-sub', '.hero-explore'], { opacity: 1, y: 0, duration: .9, stagger: .1, ease: 'expo.out' }, '-=.8')
    .fromTo('.hero-sweep', { xPercent: -60 }, { xPercent: 60, duration: 1.8, ease: 'power2.inOut' }, '-=1.2');
  // hero title: idle wave + mouse tilt + scroll spread
  gsap.delayedCall(9, function wave() {
    gsap.to('.hero-title .hw>span', { yPercent: -14, duration: .35, ease: 'power2.out', stagger: .05, yoyo: true, repeat: 1 });
    gsap.delayedCall(7, wave);
  });
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
    var tx = gsap.quickTo('.hero-title', 'rotateY', { duration: .8, ease: 'power3' }), ty = gsap.quickTo('.hero-title', 'rotateX', { duration: .8, ease: 'power3' });
    gsap.set('.hero-title', { transformPerspective: 900 });
    $('.hero').addEventListener('mousemove', function (e) { tx((e.clientX / innerWidth - .5) * 10); ty(-(e.clientY / innerHeight - .5) * 8); });
  }
  gsap.to('.hero-title', { scale: .94, opacity: .2, y: -30, filter: 'blur(4px)', ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: '60% top', scrub: true } });

  // light sweep loop + Ken Burns + scroll parallax
  gsap.to('.hero-sweep', { xPercent: 60, duration: 2.4, ease: 'power2.inOut', repeat: -1, repeatDelay: 5, delay: 6, immediateRender: false, startAt: { xPercent: -60 } });

  if (innerWidth > 640) gsap.fromTo('.hero-img', { yPercent: 0 }, { yPercent: -12, ease: 'none', scrollTrigger: { trigger: '.hero-frame', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.fromTo('.hero-frame', { clipPath: 'inset(0% 0% 0% 0% round 0px)' }, { clipPath: 'inset(0% 3% 6% 3% round 22px)', ease: 'none', scrollTrigger: { trigger: '.hero-frame', start: 'center center', end: 'bottom top', scrub: true } });
  gsap.fromTo('.hero-frame', { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut', delay: intro ? 3.2 * (seen ? .55 : 1) : .2, immediateRender: false });

  // ---------- SPLIT HEADINGS (outside hero) ----------
  function wordsIn() {
    $$('.split').forEach(function (el) {
      var ws = $$('.w>span', el); if (!ws.length || el.__st) return; el.__st = 1;
      gsap.fromTo(ws, { yPercent: 115, rotate: 4 }, { yPercent: 0, rotate: 0, duration: 1.1, stagger: .045, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 86%' } });
    });
  }
  wordsIn();

  // generic reveals
  $$('.rv').forEach(function (el) {
    gsap.fromTo(el, { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
  });
  $$('.rule').forEach(function (el) { gsap.fromTo(el, { scaleX: 0 }, { scaleX: 1, duration: 1.6, ease: 'expo.inOut', scrollTrigger: { trigger: el, start: 'top 92%' } }); });
  gsap.fromTo('.eyebrow', { opacity: 0, letterSpacing: '.6em' }, { opacity: 1, letterSpacing: '.22em', duration: 1.4, ease: 'expo.out', stagger: 0, scrollTrigger: { trigger: '.services', start: 'top 85%' } });

  // services list
  $$('.svc-list li').forEach(function (li, i) {
    gsap.fromTo(li, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .9, ease: 'expo.out', delay: (i % 2) * .06, scrollTrigger: { trigger: li, start: 'top 92%' } });
    gsap.fromTo($('i', li), { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: li, start: 'top 92%' } });
  });
  // hover image follows cursor
  var fl = $('.svc-float'), fli = $('img', fl);
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
    var fx = gsap.quickTo(fl, 'x', { duration: .6, ease: 'power3' }), fy = gsap.quickTo(fl, 'y', { duration: .6, ease: 'power3' });
    $$('.svc-list li').forEach(function (li) {
      li.addEventListener('mouseenter', function () { fli.src = li.dataset.img; gsap.to(fl, { opacity: 1, scale: 1, rotate: gsap.utils.random(-6, 6), duration: .5, ease: 'expo.out' }); });
      li.addEventListener('mouseleave', function () { gsap.to(fl, { opacity: 0, scale: .6, duration: .4, ease: 'power3.out' }); });
      li.addEventListener('mousemove', function (e) { fx(e.clientX - 125); fy(e.clientY - 155); });
    });
  }

  // ribbons: built in buildRibbons(); speed + skew react to scroll velocity
  buildRibbons();
  $$('.ribbons').forEach(function (sec) {
    var rows = $$('.mq-row', sec);
    var skewTo = gsap.quickTo(rows, 'skewX', { duration: .5, ease: 'power3' });
    ScrollTrigger.create({
      trigger: sec, start: 'top bottom', end: 'bottom top',
      onUpdate: function (s) {
        var v = gsap.utils.clamp(-12, 12, s.getVelocity() / -140); skewTo(v);
        rows.forEach(function (r) { if (r.__tw) r.__tw.timeScale(1 + Math.abs(v) / 2.5); });
      }
    });
    gsap.fromTo($('.rb1 .mq-row', sec), { xPercent: 8 }, { xPercent: -8, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo($('.rb2 .mq-row', sec), { xPercent: -8 }, { xPercent: 8, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  // work grid motion
  function workMotion() {
    $$('.wk').forEach(function (w, i) {
      gsap.fromTo(w, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'expo.inOut', delay: (i % 3) * .08, scrollTrigger: { trigger: w, start: 'top 92%' } });
      gsap.fromTo($('img', w), { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: w, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    ScrollTrigger.refresh();
  }
  // process steps: number count + line
  $$('.step i').forEach(function (el) {
    gsap.fromTo(el, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
  });

  // pricing cards 3D tilt
  $$('.plan').forEach(function (p) {
    p.addEventListener('mousemove', function (e) { var r = p.getBoundingClientRect(); gsap.to(p, { rotateY: ((e.clientX - r.left) / r.width - .5) * 8, rotateX: -((e.clientY - r.top) / r.height - .5) * 8, transformPerspective: 900, duration: .5, ease: 'power3' }); });
    p.addEventListener('mouseleave', function () { gsap.to(p, { rotateX: 0, rotateY: 0, duration: .8, ease: 'elastic.out(1,.5)' }); });
  });

  // ---------- STATS: odometer roll + pops + glow ----------
  function playStats() {
    var cards = $$('.st-card');
    gsap.killTweensOf(cards);
    cards.forEach(function (c, i) {
      var t = gsap.timeline({ delay: i * .14 });
      t.fromTo(c, { y: 90, rotateX: -35, opacity: 0, transformPerspective: 1000, transformOrigin: '50% 100%' }, { y: 0, rotateX: 0, opacity: 1, duration: 1.1, ease: 'expo.out' })
       .add(function () {}, '<');
      $$('.od', c).forEach(function (od, j) {
        var d = +od.dataset.d, inn = $('.od-in', od);
        od.classList.remove('done');
        // roll through two full loops and land on the digit (30 rows)
        t.fromTo(inn, { yPercent: 0 }, { yPercent: -((20 + d) / 30) * 100, duration: 1.8 + j * .35, ease: 'expo.inOut', onComplete: function () { od.classList.add('done'); } }, .15);
      });
      t.fromTo($('.st-unit', c), { scale: 0, rotate: -25, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: .8, ease: 'back.out(3)' }, 1.5)
       .fromTo($('.st-bar', c), { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: 'expo.inOut' }, 1.3)
       .fromTo($('p', c), { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: .8, ease: 'expo.out' }, 1.6)
       .fromTo($('.st-glow', c), { opacity: 0, scale: .4 }, { opacity: 1, scale: 1, duration: .5, ease: 'power2.out', yoyo: true, repeat: 1 }, 1.9);
    });
  }
  function statsMotion(replayNow) {
    if (replayNow) { playStats(); return; }
    gsap.set('.st-card', { opacity: 0 });
    ScrollTrigger.create({ trigger: '#stats', start: 'top 70%', onEnter: playStats, onEnterBack: playStats });
    gsap.fromTo('.st-orb', { scale: .6 }, { scale: 1.3, ease: 'none', scrollTrigger: { trigger: '#stats', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo('.st-grid-bg', { yPercent: -10 }, { yPercent: 10, ease: 'none', scrollTrigger: { trigger: '#stats', start: 'top bottom', end: 'bottom top', scrub: true } });
    var sec = $('#stats'), orb = $('.st-orb');
    if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
      var ox = gsap.quickTo(orb, 'x', { duration: 1.2, ease: 'power3' }), oy = gsap.quickTo(orb, 'y', { duration: 1.2, ease: 'power3' });
      sec.addEventListener('mousemove', function (e) { var r = sec.getBoundingClientRect(); ox(e.clientX - r.left - r.width / 2); oy(e.clientY - r.top - r.height / 2); });
      sec.addEventListener('mousemove', function (e) {
        $$('.st-card', sec).forEach(function (c) { var r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); });
      });
    }
  }
  statsMotion(false);
  root.classList.add('js-ready');

  // CTA
  gsap.fromTo('.cta-in', { scale: .88 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.cta', start: 'top bottom', end: 'center center', scrub: true } });
  gsap.fromTo('.cta-btns .btn', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: .1, ease: 'expo.out', scrollTrigger: { trigger: '.cta-btns', start: 'top 92%' } });

  // footer logo
  gsap.fromTo('.ftr-grid>div', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: .08, ease: 'expo.out', scrollTrigger: { trigger: '.ftr', start: 'top 90%' } });

  window.addEventListener('load', function () { ScrollTrigger.refresh(); placePill(); });
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { ScrollTrigger.refresh(); placePill(); });
})();
