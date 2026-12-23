/* ASTERRA ADV — Sales: leads, performance-based daily distribution, receipt, outcomes, reports, handover */
(function () {
'use strict';
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
var fmt = function (n) { return Math.round(+n || 0).toLocaleString('en-US'); };
var store = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };

/* ---------- vocabulary ---------- */
var ST = {
  new: 'في المخزن', assigned: 'اتوزعت', received: 'استلمها', no_answer: 'مردش', follow_up: 'متابعة',
  interested: 'مهتم', meeting: 'ميعاد', won: 'اتقفلت ✓', lost: 'مش مهتم', wrong: 'رقم غلط'
};
var OUTCOMES = ['no_answer', 'follow_up', 'interested', 'meeting', 'won', 'lost', 'wrong'];
var PIPE = ['no_answer', 'follow_up', 'interested', 'meeting'];
var SRC = { excel: 'شيت', manual: 'يدوي', facebook: 'فيسبوك', website: 'الموقع' };
var PKGS = ['Launch', 'Growth', 'Pro', 'مخصص'];
var LOST = ['مش مهتم', 'السعر عالي', 'عنده شركة بتشتغل معاه', 'مش وقته', 'مش بيرد خالص', 'سبب تاني'];
var WRONG = ['الرقم غلط', 'مش دكتور', 'رقم مكرر'];
var stChip = function (s) { return '<span class="chip st st-' + esc(s) + '">' + esc(ST[s] || s) + '</span>'; };

/* ---------- time (Cairo) ---------- */
var TZ = 'Africa/Cairo';
var dayF = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
var dayOf = function (t) { return dayF.format(new Date(t)); };
var today = function () { return dayOf(Date.now()); };
var addDays = function (d, n) { var x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
var hourNow = function () { return +new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: 'numeric', hourCycle: 'h23' }).format(new Date()) % 24; };
var TIMEF = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { timeZone: TZ, hour: 'numeric', minute: '2-digit' });
var DATEF = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' });
var SDATEF = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { timeZone: TZ, day: 'numeric', month: 'short' });
var tm = function (t) { return t ? TIMEF.format(new Date(t)) : ''; };
var sd = function (t) { return t ? SDATEF.format(new Date(String(t).length === 10 ? t + 'T12:00:00Z' : t)) : ''; };
var ago = function (t) { var s = Math.max(0, (Date.now() - new Date(t)) / 1000); if (s < 60) return 'دلوقتي'; if (s < 3600) return 'من ' + Math.round(s / 60) + ' د'; if (s < 86400) return 'من ' + Math.round(s / 3600) + ' س'; return sd(t); };
var monthStart = function () { return today().slice(0, 8) + '01'; };

/* ---------- phone ---------- */
function normPhone(p) {
  if (!p) return null;
  var d = String(p).replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }).replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); }).replace(/\D/g, '');
  if (d.indexOf('00') === 0) d = d.slice(2);
  if (d.length === 11 && d.indexOf('01') === 0) d = '2' + d;
  if (d.length === 10 && /^1[0125]/.test(d)) d = '20' + d;
  if (d.length === 10 && d.indexOf('05') === 0) d = '966' + d.slice(1);
  if (d.length === 9 && d.charAt(0) === '5') d = '966' + d;
  return d.length < 8 || d.length > 15 ? null : d;
}
var telOf = function (l) { return '+' + (l.phone_norm || normPhone(l.phone) || ''); };
var showPhone = function (l) { var n = l.phone_norm || ''; if (/^20\d{10}$/.test(n)) return '0' + n.slice(2, 5) + ' ' + n.slice(5, 8) + ' ' + n.slice(8); if (/^966\d{9}$/.test(n)) return '0' + n.slice(3, 5) + ' ' + n.slice(5, 8) + ' ' + n.slice(8); return l.phone || n; };
var drName = function (l) { var n = (l.name || '').trim(); if (!n) return 'بدون اسم'; return /^(د\.|د |دكتور|دكتورة|Dr)/i.test(n) ? n : 'د. ' + n; };

/* ---------- state ---------- */
var S = { api: null, uid: '', me: null, mgr: false, members: {}, leads: new Map(), reps: [], settings: null, reports: [], runs: [], outs: [], tab: '', sub: 'today', f: { q: '', st: 'active', rep: '', src: '', spec: '' }, sel: new Set(), page: 0, rt: 0 };
var name = function (uid) { var m = S.members[uid]; return m ? (m.name || 'بدون اسم') : (uid ? 'عضو' : '—'); };
var ini = function (uid) { return (name(uid).trim()[0] || '•'); };
var salesMembers = function () { return Object.keys(S.members).filter(function (id) { var m = S.members[id]; return m.kind === 'sales' && m.status === 'active'; }); };
var leadsArr = function () { return Array.from(S.leads.values()); };

/* ---------- UI helpers ---------- */
function toast(msg, kind) { var el = document.createElement('div'); el.className = 'toast ' + (kind || ''); el.textContent = msg; $('#toasts').appendChild(el); setTimeout(function () { el.remove(); }, kind === 'err' ? 6000 : 3200); }
function errMsg(e) {
  var m = String(e && (e.message || e.error_description) || e || '');
  if (/not allowed|permission/i.test(m)) return 'مش مسموحلك تعمل الخطوة دي';
  if (/already handed/.test(m)) return 'الليد دي اتحولت لعميل خلاص';
  if (/not won/.test(m)) return 'لازم الليد تبقى مقفولة الأول';
  if (/Failed to fetch|NetworkError/i.test(m)) return 'النت فاصل، جرّب تاني';
  return m || 'حصلت مشكلة';
}
async function run(btn, fn) {
  if (btn) { btn.disabled = true; btn.dataset.t = btn.innerHTML; btn.innerHTML = '…'; }
  try { return await fn(); } catch (e) { console.error(e); toast(errMsg(e), 'err'); }
  finally { if (btn && btn.isConnected) { btn.disabled = false; btn.innerHTML = btn.dataset.t; } }
}
function gate(html) { $('#loading').hidden = true; $('#app').hidden = true; var g = $('#gate'); g.hidden = false; g.innerHTML = '<div class="box"><img src="../assets/favicon.png" width="52" height="52" alt="">' + html + '</div>'; }
function setLogo() { $('#logo').src = document.documentElement.dataset.theme === 'light' ? '../assets/mark-navy.png' : '../assets/mark-white.png'; }
setLogo();
$('#themeBtn').onclick = function () { var t = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'; document.documentElement.dataset.theme = t; store('ast-sales-theme', t); setLogo(); };
function livePill(ok, t) { $('#livePill').classList.toggle('off', !ok); $('#livePillT').textContent = t; }
function openSheet(html) { $('#spanel').innerHTML = html; $('#sheet').hidden = false; var f = $('#spanel input, #spanel select, #spanel textarea, #spanel button'); if (f) f.focus(); }
function closeSheet() { $('#sheet').hidden = true; $('#spanel').innerHTML = ''; }
function openDrawer(html) { $('#dpanel').innerHTML = html; $('#drawer').hidden = false; }
function closeDrawer() { $('#drawer').hidden = true; $('#dpanel').innerHTML = ''; S.openLead = null; }
document.addEventListener('click', function (e) { if (e.target.closest('[data-close-sheet]')) closeSheet(); if (e.target.closest('[data-close]')) closeDrawer(); });
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (!$('#sheet').hidden) closeSheet(); else if (!$('#drawer').hidden) closeDrawer(); } });

/* ---------- API (Supabase) ---------- */
function makeApi(sb) {
  var q = async function (p) { var r = await p; if (r.error) throw r.error; return r.data; };
  var paged = async function (mk) { var out = []; for (var i = 0; i < 200; i++) { var d = await q(mk().range(i * 1000, i * 1000 + 999)); out = out.concat(d); if (d.length < 1000) break; } return out; };
  return {
    session: async function () { return (await sb.auth.getSession()).data.session; },
    signIn: function (e, p) { return sb.auth.signInWithPassword({ email: e, password: p }); },
    signOut: function () { return sb.auth.signOut(); },
    members: async function () { var r = await q(sb.from('docs').select('id,data').eq('col', 'members')); var o = {}; r.forEach(function (x) { o[x.id] = x.data || {}; }); return o; },
    isManager: async function () { return (await q(sb.rpc('ah_manager'))) === true; },
    leads: function () { return paged(function () { return sb.from('sales_leads').select('*').order('created_at', { ascending: false }); }); },
    reps: function () { return q(sb.from('sales_reps').select('*')); },
    settings: function () { return q(sb.from('sales_settings').select('*').eq('id', 1).maybeSingle()); },
    reports: function (since) { return q(sb.from('sales_reports').select('*').gte('day', since).order('day', { ascending: false })); },
    runs: function (since) { return q(sb.from('sales_runs').select('*').gte('day', since).order('id', { ascending: false })); },
    outs: function (sinceIso) { return paged(function () { return sb.from('sales_log').select('lead_id,by,to_status,at').eq('kind', 'outcome').gte('at', sinceIso).order('at', { ascending: false }); }); },
    log: function (id) { return q(sb.from('sales_log').select('*').eq('lead_id', id).order('at', { ascending: false }).limit(100)); },
    rpc: function (fn, args) { return q(sb.rpc(fn, args || {})); },
    saveRep: function (row) { return q(sb.from('sales_reps').upsert(row)); },
    saveSettings: function (patch) { return q(sb.from('sales_settings').update(patch).eq('id', 1)); },
    delLeads: function (ids) { return q(sb.from('sales_leads').delete().in('id', ids)); },
    subscribe: function (cb) {
      sb.channel('sales-live')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'sales_leads' }, function (p) { cb('lead', p); })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'sales_reports' }, function (p) { cb('report', p); })
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'sales_runs' }, function (p) { cb('run', p); })
        .subscribe(function (st) { cb('status', st); });
    },
    apps: function () { return paged(function () { return sb.from('job_applications').select('*').order('created_at', { ascending: false }); }); },
    saveApp: function (id, patch) { return q(sb.from('job_applications').update(patch).eq('id', id)); },
    delApp: async function (a) { if (a.cv_path) { try { await sb.storage.from('careers-cv').remove([a.cv_path]); } catch (e) {} } return q(sb.from('job_applications').delete().eq('id', a.id)); },
    cvUrl: async function (path) { var r = await sb.storage.from('careers-cv').createSignedUrl(path, 600); if (r.error) throw r.error; return r.data.signedUrl; },
    jobs: function () { return q(sb.from('careers_jobs').select('*').order('sort')); },
    setJob: function (id, open) { return q(sb.from('careers_jobs').update({ open: open }).eq('id', id)); },
    subscribeApps: function (cb) { sb.channel('apps-live').on('postgres_changes', { event: '*', schema: 'public', table: 'job_applications' }, cb).subscribe(); },
    intakeUrl: function () { var c = window.ASTERRA_CONFIG || {}; return { url: c.url + '/rest/v1/rpc/sales_intake', key: c.anonKey }; }
  };
}

/* ---------- loading ---------- */
async function loadAll() {
  var since30 = addDays(today(), -30);
  var jobs = [S.api.members(), S.api.leads(), S.api.reports(since30), S.api.runs(addDays(today(), -14))];
  if (S.mgr) jobs.push(S.api.reps(), S.api.settings(), S.api.outs(new Date(Date.now() - 31 * 864e5).toISOString()));
  var r = await Promise.all(jobs);
  S.members = r[0]; S.leads = new Map(r[1].map(function (l) { return [l.id, l]; })); S.reports = r[2]; S.runs = r[3];
  if (S.mgr) { S.reps = r[4] || []; S.settings = r[5]; S.outs = r[6] || []; try { S.apps = S.api.apps ? await S.api.apps() : []; S.jobs = S.api.jobs ? await S.api.jobs() : []; } catch (e) { S.apps = null; } }
}
var rt = 0;
function render() { cancelAnimationFrame(rt); rt = requestAnimationFrame(draw); }
function onLive(kind, p) {
  if (kind === 'status') { livePill(p === 'SUBSCRIBED', p === 'SUBSCRIBED' ? 'مباشر' : 'بيتوصل…'); return; }
  if (kind === 'lead') {
    if (p.eventType === 'DELETE') S.leads.delete(p.old && p.old.id);
    else { var l = p.new; if (!S.mgr && l.assignee !== S.uid) S.leads.delete(l.id); else S.leads.set(l.id, l); }
    if (S.openLead && p.new && p.new.id === S.openLead) showLead(S.openLead, true);
  }
  if (kind === 'report') { var n = p.new; S.reports = S.reports.filter(function (x) { return !(x.day === n.day && x.uid === n.uid); }); S.reports.unshift(n); }
  if (kind === 'run') { S.runs.unshift(p.new); }
  render();
}

/* ---------- tabs ---------- */
var MTABS = [['overview', 'لوحة السيلز'], ['leads', 'الداتا'], ['import', 'إضافة داتا'], ['reports', 'التقارير'], ['handover', 'التسليم'], ['apps', 'المتقدمين'], ['team', 'الفريق والإعدادات']];
var RTABS = [['today', 'النهارده'], ['follow', 'متابعاتي'], ['mine', 'كل أرقامي'], ['report', 'تقرير اليوم']];
function drawTabs() {
  var tabs = S.mgr ? MTABS : RTABS;
  var counts = {};
  if (S.mgr) { counts.handover = leadsArr().filter(function (l) { return l.status === 'won' && !l.client_id; }).length; counts.apps = (S.apps || []).filter(function (a) { return a.status === 'new'; }).length; }
  else { counts.follow = myFollow().length; counts.today = myToday().filter(function (l) { return !isDone(l); }).length; }
  $('#tabs').innerHTML = tabs.map(function (t) { return '<button data-tab="' + t[0] + '" aria-pressed="' + (S.tab === t[0]) + '">' + t[1] + (counts[t[0]] ? '<span class="cnt">' + counts[t[0]] + '</span>' : '') + '</button>'; }).join('');
}
$('#tabs').onclick = function (e) { var b = e.target.closest('[data-tab]'); if (!b) return; S.tab = b.dataset.tab; S.page = 0; store('ast-sales-tab', S.tab); window.scrollTo(0, 0); render(); };
function draw() {
  drawTabs();
  var v = S.mgr ? ({ overview: vOverview, leads: vLeads, import: vImport, reports: vReports, handover: vHandover, apps: vApps, team: vTeam }[S.tab] || vOverview)
               : ({ today: vRepToday, follow: vRepFollow, mine: vRepMine, report: vRepReport }[S.tab] || vRepToday);
  var keep = document.activeElement && document.activeElement.id;
  var pos = keep && document.activeElement.selectionStart;
  $('#app').innerHTML = v();
  if (keep && $('#' + keep)) { var el = $('#' + keep); el.focus(); try { if (pos != null) el.setSelectionRange(pos, pos); } catch (e) {} }
}

/* =====================================================================
   MANAGER
   ===================================================================== */
function todayRun() { var d = today(); return S.runs.filter(function (r) { return r.day === d; }); }
function repStats() {
  var d = today(), since = Date.now() - 30 * 864e5, L = leadsArr();
  var run = todayRun()[todayRun().length - 1];
  var wts = {}; S.runs.filter(function (r) { return r.day === d; }).forEach(function (r) { ((r.summary || {}).reps || []).forEach(function (x) { wts[x.uid] = x.w; }); });
  var repRow = {}; S.reps.forEach(function (r) { repRow[r.uid] = r; });
  var ids = salesMembers(); Object.keys(repRow).forEach(function (u) { if (ids.indexOf(u) < 0 && S.members[u]) ids.push(u); });
  return ids.map(function (u) {
    var mine = L.filter(function (l) { return l.assignee === u; });
    var tdy = mine.filter(function (l) { return l.assigned_day === d; });
    var rec = tdy.filter(function (l) { return l.received_at; });
    var worked = tdy.filter(isDone);
    var handled = new Set(S.outs.filter(function (o) { return o.by === u && new Date(o.at) > since; }).map(function (o) { return o.lead_id; })).size;
    var won = L.filter(function (l) { return l.won_by === u && l.won_at && new Date(l.won_at) > since; });
    var rep = S.reports.find(function (r) { return r.uid === u && r.day === d; });
    var firstRec = rec.map(function (l) { return l.received_at; }).sort()[0];
    return { uid: u, row: repRow[u] || {}, w: wts[u], today: tdy.length, rec: rec.length, recAt: firstRec, worked: worked.length,
      pipe: mine.filter(function (l) { return l.status === 'interested' || l.status === 'meeting'; }).length,
      won: won.length, wonVal: won.reduce(function (a, l) { return a + (+l.deal_value || 0); }, 0), handled: handled,
      rate: handled ? won.length / handled : 0, report: rep };
  });
}
function vOverview() {
  var L = leadsArr(), d = today(), ms = monthStart();
  var pool = L.filter(function (l) { return l.status === 'new' && !l.assignee; }).length;
  var tdy = L.filter(function (l) { return l.assigned_day === d; });
  var worked = tdy.filter(isDone).length;
  var reps = repStats(), conf = reps.filter(function (r) { return r.today && r.rec === r.today; }).length, withToday = reps.filter(function (r) { return r.today; }).length;
  var wonM = L.filter(function (l) { return l.status === 'won' && l.won_at && dayOf(l.won_at) >= ms; });
  var handled30 = new Set(S.outs.map(function (o) { return o.lead_id; })).size, won30 = L.filter(function (l) { return l.won_at && Date.now() - new Date(l.won_at) < 30 * 864e5; }).length;
  var runs = todayRun(), last = runs[0];
  var s = S.settings || {};
  var runBox = last
    ? '<div class="note">آخر توزيع النهارده: <b>' + tm(last.at) + '</b> (' + (last.mode === 'auto' ? 'تلقائي' : 'يدوي' + (last.by ? ' من ' + esc(name(last.by)) : '')) + ')</div>' +
      '<div class="frow" style="margin-top:12px">' + mini('اتوزع', (last.summary || {}).assigned) + mini('رجعت للمخزن', (last.summary || {}).returned) + mini('اتقفلت تلقائي', (last.summary || {}).closed) + mini('فاضل في المخزن', pool) + '</div>'
    : '<div class="note">لسه ماحصلش توزيع النهارده. التوزيع التلقائي الساعة <b>' + (s.run_hour != null ? s.run_hour : 9) + ':00</b> بتوقيت القاهرة، وتقدر توزّع دلوقتي.</div>';
  var statusCounts = {}; L.forEach(function (l) { statusCounts[l.status] = (statusCounts[l.status] || 0) + 1; });
  var funnel = ['new', 'assigned', 'received', 'no_answer', 'follow_up', 'interested', 'meeting', 'won', 'lost', 'wrong'].map(function (k) { return { l: ST[k], v: statusCounts[k] || 0 }; });
  var srcCounts = {}; L.forEach(function (l) { var k = SRC[l.source] || l.source; srcCounts[k] = srcCounts[k] || { v: 0, w: 0 }; srcCounts[k].v++; if (l.status === 'won') srcCounts[k].w++; });
  var srcs = Object.keys(srcCounts).map(function (k) { return { l: k, v: srcCounts[k].v, w: srcCounts[k].w }; }).sort(function (a, b) { return b.v - a.v; });
  return (pool === 0 && !L.length ? '<div class="banner">مفيش داتا لسه. ابدأ من <b>إضافة داتا</b> وارفع شيت الدكاترة.</div>' : '') +
    '<section class="grid g-kpi">' +
      kpi('في المخزن', fmt(pool), 'مستنية تتوزع', true) +
      kpi('اتوزع النهارده', fmt(tdy.length), 'على ' + withToday + ' سيلز') +
      kpi('أكدوا الاستلام', conf + ' <small style="font-size:.55em;color:var(--mut)">من ' + withToday + '</small>', !withToday ? 'مفيش توزيع النهارده لسه' : conf < withToday ? 'فيه ناس لسه مأكدتش' : 'الكل أكد ✓') +
      kpi('اتشغل النهارده', fmt(worked) + ' <small style="font-size:.55em;color:var(--mut)">من ' + fmt(tdy.length) + '</small>', tdy.length ? Math.round(worked / tdy.length * 100) + '% من داتا النهارده' : '—') +
      kpi('صفقات الشهر', fmt(wonM.length), fmt(wonM.reduce(function (a, l) { return a + (+l.deal_value || 0); }, 0)) + ' ج') +
      kpi('معدل القفل', handled30 ? (Math.round(won30 / handled30 * 1000) / 10) + '%' : '—', 'آخر ٣٠ يوم') +
    '</section>' +
    '<section class="grid g-21">' +
      '<div class="panel"><div class="ph"><h2>الفريق النهارده</h2><p>الوزن = نصيب كل واحد من الداتا حسب أداءه</p></div>' + teamTable(reps) + '</div>' +
      '<div class="panel"><div class="ph"><h2>التوزيع اليومي</h2><span class="sp"></span><button class="btn s" id="runNow">وزّع دلوقتي</button></div>' + runBox +
        '<p class="note" style="margin-top:12px">كل يوم: الداتا اللي ماتشتغلتش بترجع للمخزن، وبعدين المخزن بيتقسم على السيلز المتاحين. اللي بيقفل أكتر بياخد أكتر، واللي مابيسلّمش تقريره بيقل نصيبه. والرقم مابيرجعش لنفس الشخص اللي جربه قبل كده.</p></div>' +
    '</section>' +
    '<section class="grid g-11">' +
      '<div class="panel"><div class="ph"><h2>حالة كل الداتا</h2></div>' + bars(funnel) + '</div>' +
      '<div class="panel"><div class="ph"><h2>مصادر الداتا</h2><p>العدد · واتقفل منها كام</p></div>' + bars(srcs, function (i) { return fmt(i.v) + (i.w ? ' <small class="note">· ' + i.w + ' اتقفلت</small>' : ''); }) + '</div>' +
    '</section>';
}
function mini(l, v) { return '<div class="panel" style="padding:10px 12px;box-shadow:none;background:var(--bg2)"><div class="note">' + l + '</div><div class="kv" style="font-size:20px;font-weight:600">' + fmt(v || 0) + '</div></div>'; }
function kpi(l, v, d, hero) { return '<div class="panel kpi' + (hero ? ' hero' : '') + '"><span class="kl">' + l + '</span><span class="kv">' + v + '</span><span class="kd">' + d + '</span></div>'; }
function bars(items, f) {
  if (!items.length || !items.some(function (i) { return i.v; })) return '<p class="empty">لسه مفيش بيانات.</p>';
  var max = Math.max.apply(null, items.map(function (i) { return i.v; })) || 1;
  return '<div class="bars">' + items.map(function (i) { return '<div class="bar1"><span>' + esc(i.l) + '</span><span class="bt"><span class="bf" style="width:' + (i.v / max * 78) + '%"></span><span class="bv">' + (f ? f(i) : fmt(i.v)) + '</span></span></div>'; }).join('') + '</div>';
}
function teamTable(reps) {
  if (!reps.length) return '<p class="empty">مفيش سيلز لسه. أي حد يسجّل في أستيرا هَب ويختار "سيلز"، وبعد ما توافق عليه من صفحة الفريق هيظهر هنا.</p>';
  return '<div class="tw"><table class="t"><thead><tr><th>السيلز</th><th>الوزن</th><th>داتا النهارده</th><th>الاستلام</th><th>الشغل</th><th>مهتم / ميعاد</th><th>صفقات ٣٠ يوم</th><th>معدل القفل</th><th>التقرير</th></tr></thead><tbody>' +
    reps.map(function (r) {
      var p = r.today ? Math.round(r.worked / r.today * 100) : 0;
      var off = r.row.active === false ? ' <span class="chip">موقوف</span>' : (r.row.off_until && r.row.off_until >= today() ? ' <span class="chip">إجازة</span>' : '');
      return '<tr data-rep="' + esc(r.uid) + '"><td><span class="rep-name"><i class="av">' + esc(ini(r.uid)) + '</i>' + esc(name(r.uid)) + off + '</span></td>' +
        '<td class="n">' + (r.w != null ? '×' + (+r.w).toFixed(2) : '—') + '</td>' +
        '<td class="n">' + r.today + '</td>' +
        '<td>' + (!r.today ? '<span class="no">—</span>' : r.rec === r.today ? '<span class="yes">✓ ' + tm(r.recAt) + '</span>' : '<span class="chip st st-no_answer">لسه</span>') + '</td>' +
        '<td><div style="display:flex;gap:8px;align-items:center"><div class="prog' + (p === 100 ? ' ok' : '') + '"><i style="width:' + p + '%"></i></div><span class="n" dir="ltr">' + r.worked + '/' + r.today + '</span></div></td>' +
        '<td class="n">' + r.pipe + '</td>' +
        '<td class="n">' + r.won + (r.wonVal ? '<span class="sub">' + fmt(r.wonVal) + ' ج</span>' : '') + '</td>' +
        '<td class="n">' + (r.handled ? (Math.round(r.rate * 1000) / 10) + '%' : '—') + '</td>' +
        '<td>' + (r.report ? '<span class="yes">✓ ' + tm(r.report.at) + '</span>' : '<span class="no">لسه</span>') + '</td></tr>';
    }).join('') + '</tbody></table></div>';
}

/* ---------- leads table ---------- */
function filtered() {
  var f = S.f, q = f.q.trim().toLowerCase(), qd = q.replace(/\D/g, '');
  return leadsArr().filter(function (l) {
    if (f.st === 'active' && ['won', 'lost', 'wrong'].indexOf(l.status) >= 0) return false;
    if (f.st && f.st !== 'active' && f.st !== 'all' && l.status !== f.st) return false;
    if (f.rep === '_none' && l.assignee) return false;
    if (f.rep && f.rep !== '_none' && l.assignee !== f.rep) return false;
    if (f.src && l.source !== f.src) return false;
    if (f.spec && l.specialty !== f.spec) return false;
    if (q && !((l.name + ' ' + l.clinic + ' ' + l.city + ' ' + l.specialty + ' ' + l.area).toLowerCase().indexOf(q) >= 0 || (qd.length >= 4 && (l.phone_norm || '').indexOf(qd) >= 0))) return false;
    return true;
  });
}
function vLeads() {
  var rows = filtered(), P = 50, pages = Math.max(1, Math.ceil(rows.length / P));
  if (S.page >= pages) S.page = pages - 1;
  var page = rows.slice(S.page * P, S.page * P + P);
  var specs = Array.from(new Set(leadsArr().map(function (l) { return l.specialty; }).filter(Boolean))).sort();
  var srcs = Array.from(new Set(leadsArr().map(function (l) { return l.source; }))).sort();
  var reps = salesMembers();
  var allSel = page.length && page.every(function (l) { return S.sel.has(l.id); });
  return '<section class="panel">' +
    '<div class="filters" style="margin-bottom:12px">' +
      '<input class="inp q" id="fq" placeholder="دوّر بالاسم أو الرقم أو العيادة أو المدينة" value="' + esc(S.f.q) + '">' +
      sel('fst', S.f.st, [['active', 'الشغالة'], ['all', 'الكل']].concat(Object.keys(ST).map(function (k) { return [k, ST[k]]; }))) +
      sel('frep', S.f.rep, [['', 'كل السيلز'], ['_none', 'مش متوزعة']].concat(reps.map(function (u) { return [u, name(u)]; }))) +
      sel('fsrc', S.f.src, [['', 'كل المصادر']].concat(srcs.map(function (k) { return [k, SRC[k] || k]; }))) +
      (specs.length ? sel('fspec', S.f.spec, [['', 'كل التخصصات']].concat(specs.map(function (k) { return [k, k]; }))) : '') +
    '</div>' +
    (S.sel.size ? '<div class="bulk"><b>' + S.sel.size + ' متحددين</b><span class="sp"></span>' +
      '<select class="sel" id="bTo" style="width:auto;min-height:34px"><option value="">انقلهم لـ…</option>' + reps.map(function (u) { return '<option value="' + esc(u) + '">' + esc(name(u)) + '</option>'; }).join('') + '</select>' +
      '<button class="btn s" id="bMove">انقل</button><button class="btn s ghost" id="bPool">رجّعهم للمخزن</button><button class="btn s bad" id="bDel">امسح</button><button class="btn s ghost" id="bClr">إلغاء التحديد</button></div>' : '') +
    '<div class="ph" style="margin:0 0 6px"><p>' + fmt(rows.length) + ' رقم</p></div>' +
    (page.length ? '<div class="tw"><table class="t"><thead><tr><th><input type="checkbox" id="selAll" ' + (allSel ? 'checked' : '') + ' aria-label="تحديد الصفحة"></th><th>الدكتور</th><th>الرقم</th><th>الحالة</th><th>مع مين</th><th>آخر حركة</th><th>المصدر</th></tr></thead><tbody>' +
      page.map(function (l) {
        return '<tr data-lead="' + l.id + '"><td><input type="checkbox" data-sel="' + l.id + '" ' + (S.sel.has(l.id) ? 'checked' : '') + ' aria-label="تحديد"></td>' +
          '<td>' + esc(drName(l)) + '<span class="sub">' + esc([l.specialty, l.clinic, l.city].filter(Boolean).join(' · ')) + '</span></td>' +
          '<td class="n" dir="ltr" style="text-align:end">' + esc(showPhone(l)) + '</td>' +
          '<td>' + stChip(l.status) + (l.recycles ? ' <span class="chip" title="اتوزعت قبل كده">↻' + l.recycles + '</span>' : '') + '</td>' +
          '<td>' + (l.assignee ? esc(name(l.assignee)) : '<span class="no">—</span>') + '</td>' +
          '<td class="note">' + ago(l.last_touch || l.assigned_at || l.created_at) + '</td>' +
          '<td>' + esc(SRC[l.source] || l.source) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="pager"><span>صفحة ' + (S.page + 1) + ' من ' + pages + '</span><button class="btn s ghost" id="pPrev" ' + (S.page ? '' : 'disabled') + '>السابقة</button><button class="btn s ghost" id="pNext" ' + (S.page < pages - 1 ? '' : 'disabled') + '>التالية</button></div>'
      : '<p class="empty">مفيش أرقام بالفلتر ده.</p>') +
  '</section>';
}
function sel(id, v, opts) { return '<select class="sel" id="' + id + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === v ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; }

/* ---------- lead drawer ---------- */
async function showLead(id, refresh) {
  var l = S.leads.get(id); if (!l) return;
  S.openLead = id;
  var log = [];
  try { log = await S.api.log(id); } catch (e) {}
  var KL = { import: 'اتضافت', assign: 'اتوزعت على', return: 'رجعت للمخزن', receive: 'اتأكد استلامها', outcome: 'نتيجة', note: 'ملاحظة', reassign: 'اتنقلت', handover: 'اتحولت لعميل' };
  var reps = salesMembers();
  openDrawer('<div class="ph" style="margin:0"><h3>' + esc(drName(l)) + '</h3><span class="sp"></span><button class="ib" data-close aria-label="قفل">✕</button></div>' +
    '<div>' + stChip(l.status) + (l.client_id ? ' <span class="chip st st-won">اتحوّل لعميل</span>' : '') + '</div>' +
    '<dl class="kvs"><dt>الرقم</dt><dd dir="ltr" style="text-align:end">' + esc(showPhone(l)) + '</dd>' +
      kv('التخصص', l.specialty) + kv('العيادة', l.clinic) + kv('المدينة', [l.city, l.area].filter(Boolean).join(' · ')) + kv('الإيميل', l.email) +
      '<dt>مع</dt><dd>' + (l.assignee ? esc(name(l.assignee)) : '—') + '</dd>' +
      kv('المصدر', (SRC[l.source] || l.source) + (l.batch ? ' · ' + l.batch : '')) +
      (l.next_follow ? kv('المتابعة الجاية', sd(l.next_follow)) : '') +
      (l.status === 'won' ? kv('الصفقة', [l.package, l.deal_value ? fmt(l.deal_value) + ' ج' : ''].filter(Boolean).join(' · ')) : '') +
      (l.lost_reason ? kv('السبب', l.lost_reason) : '') + kv('ملاحظات', l.notes) + kv('آخر ملاحظة', l.last_note) + '</dl>' +
    '<div class="acts"><a class="btn s ghost" href="tel:' + esc(telOf(l)) + '">اتصال</a><a class="btn s ghost" target="_blank" rel="noopener" href="' + waLink(l) + '">واتساب</a></div>' +
    (l.client_id ? '' :
      '<div class="f"><label>غيّر النتيجة</label><div class="outs">' + OUTCOMES.map(function (k) { return '<button data-out="' + k + '" data-id="' + l.id + '" class="' + (k === 'won' ? 'won' : k === 'lost' || k === 'wrong' ? 'lost' : '') + '">' + esc(ST[k]) + '</button>'; }).join('') + '</div></div>' +
      '<div class="frow"><div class="f"><label for="dTo">انقلها لـ</label><select class="sel" id="dTo"><option value="">اختار…</option><option value="_pool">رجّعها للمخزن</option>' + reps.map(function (u) { return '<option value="' + esc(u) + '"' + (u === l.assignee ? ' disabled' : '') + '>' + esc(name(u)) + '</option>'; }).join('') + '</select></div></div>') +
    (l.status === 'won' && !l.client_id ? '<button class="btn ok" data-hand="' + l.id + '">حوّلها لعميل في الهَب</button>' : '') +
    '<div class="f"><label for="dNote">ملاحظة</label><textarea class="inp" id="dNote" maxlength="1000" placeholder="اكتب ملاحظة تتسجل في تاريخ الرقم"></textarea><button class="btn s ghost" data-note="' + l.id + '">سجّل الملاحظة</button></div>' +
    '<div><h3 style="font-size:15px;margin-bottom:8px">تاريخ الرقم</h3><div class="tl">' + (log.length ? log.map(function (g) {
      var t = KL[g.kind] || g.kind;
      if (g.kind === 'assign') t += ' ' + name(g.by);
      if (g.kind === 'outcome') t += ': ' + (ST[g.to_status] || g.to_status) + ' (' + name(g.by) + ')';
      if (g.kind === 'reassign') t += (g.meta && g.meta.to ? ' لـ ' + name(g.meta.to) : ' للمخزن');
      return '<div>' + esc(t) + (g.note ? '<br>' + esc(g.note) : '') + '<small>' + sd(g.at) + ' · ' + tm(g.at) + '</small></div>';
    }).join('') : '<div class="note">مفيش حركات.</div>') + '</div></div>' +
    '<button class="btn s bad" data-del1="' + l.id + '" style="justify-self:start">امسح الرقم ده</button>');
}
function kv(k, v) { return v ? '<dt>' + k + '</dt><dd>' + esc(v) + '</dd>' : ''; }
function waLink(l) {
  var t = (S.settings && S.settings.wa_template) || S.waTpl || 'أهلاً دكتور {name}، معاك {rep} من ASTERRA ADV.';
  var nm = (l.name || '').replace(/^(د\.|د |دكتور|دكتورة|Dr\.?)\s*/i, '');
  t = t.replace(/\{name\}/g, nm).replace(/\{rep\}/g, name(S.uid));
  return 'https://wa.me/' + (l.phone_norm || '') + '?text=' + encodeURIComponent(t);
}

/* ---------- import ---------- */
var IMP = null;
var FIELDS = [['name', 'اسم الدكتور', /اسم|الاسم|name|doctor|دكتور/i], ['phone', 'الموبايل', /موبايل|محمول|رقم|تليفون|هاتف|phone|mobile|tel|whats|واتس/i],
  ['specialty', 'التخصص', /تخصص|specialt|speciality/i], ['clinic', 'العيادة', /عياد|clinic|مستشفى|مركز|hospital|center|centre/i],
  ['city', 'المدينة', /مدين|محافظ|city|governorate/i], ['area', 'المنطقة', /منطق|حي|area|district/i],
  ['email', 'الإيميل', /mail|ايميل|إيميل|بريد/i], ['notes', 'ملاحظات', /ملاحظ|notes?|comment|تعليق/i]];
function vImport() {
  var s = S.settings || {}, iu = S.api.intakeUrl();
  var body;
  if (!IMP) {
    body = '<label class="drop" id="drop"><input type="file" id="file" accept=".xlsx,.xls,.csv" hidden><b>اسحب ملف الإكسيل هنا أو اضغط تختاره</b><span class="note">xlsx أو xls أو csv. أول صف لازم يكون عناوين الأعمدة (الاسم، الموبايل، التخصص…). الأرقام المكررة بتتشال لوحدها.</span></label>';
  } else {
    var map = IMP.map, rows = IMP.rows;
    var mapped = rows.map(function (r) { var o = {}; FIELDS.forEach(function (f) { if (map[f[0]] != null && map[f[0]] !== '') o[f[0]] = String(r[map[f[0]]] == null ? '' : r[map[f[0]]]).trim(); }); return o; });
    var valid = mapped.filter(function (o) { return normPhone(o.phone); });
    var uniq = new Set(valid.map(function (o) { return normPhone(o.phone); }));
    var exist = 0; uniq.forEach(function (p) { if (S.byPhone && S.byPhone.has(p)) exist++; });
    IMP.mapped = mapped;
    body = '<div class="ph"><h2>' + esc(IMP.file) + '</h2><p>' + fmt(rows.length) + ' صف</p><span class="sp"></span><button class="btn s ghost" id="impCancel">ملف تاني</button></div>' +
      '<div class="frow">' + FIELDS.map(function (f) { return '<div class="f"><label>' + f[1] + (f[0] === 'phone' ? ' *' : '') + '</label><select class="sel" data-map="' + f[0] + '"><option value="">—</option>' + IMP.headers.map(function (h, i) { return '<option value="' + i + '"' + (String(map[f[0]]) === String(i) ? ' selected' : '') + '>' + esc(h || ('عمود ' + (i + 1))) + '</option>'; }).join('') + '</select></div>'; }).join('') + '</div>' +
      '<div class="frow" style="margin-top:14px">' + mini('هيتضاف (تقريباً)', Math.max(0, uniq.size - exist)) + mini('موجودين قبل كده', exist) + mini('مكرر جوه الملف', valid.length - uniq.size) + mini('رقمه مش سليم', mapped.length - valid.length) + '</div>' +
      '<div class="f" style="margin-top:12px"><label for="impBatch">اسم الدفعة (عشان تعرف الداتا دي جت منين)</label><input class="inp" id="impBatch" value="' + esc(IMP.batch) + '"></div>' +
      '<div class="tw" style="margin-top:12px"><table class="t"><thead><tr>' + FIELDS.map(function (f) { return '<th>' + f[1] + '</th>'; }).join('') + '</tr></thead><tbody>' +
        mapped.slice(0, 6).map(function (o) { return '<tr style="cursor:default">' + FIELDS.map(function (f) { var v = o[f[0]] || ''; return '<td' + (f[0] === 'phone' && v && !normPhone(v) ? ' style="color:var(--bad)"' : '') + '>' + esc(v.slice(0, 40)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' +
      '<div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="impGo"' + (map.phone == null || map.phone === '' ? ' disabled' : '') + '>ضيف ' + fmt(Math.max(0, uniq.size - exist)) + ' رقم للمخزن</button><span class="note" style="align-self:center">بعد الإضافة بتتوزع في التوزيع الجاي، أو اضغط "وزّع دلوقتي" من لوحة السيلز.</span></div>';
  }
  return '<section class="grid g-21"><div class="panel"><div class="ph"><h2>رفع شيت إكسيل</h2></div>' + body + '</div>' +
    '<div class="panel"><div class="ph"><h2>إضافة رقم واحد</h2></div><form id="addOne" class="grid" style="gap:10px">' +
      '<div class="f"><label for="aName">اسم الدكتور</label><input class="inp" id="aName" maxlength="120"></div>' +
      '<div class="f"><label for="aPhone">الموبايل *</label><input class="inp" id="aPhone" inputmode="tel" dir="ltr" maxlength="40"></div>' +
      '<div class="frow"><div class="f"><label for="aSpec">التخصص</label><input class="inp" id="aSpec" maxlength="80" list="specDL"></div><div class="f"><label for="aCity">المدينة</label><input class="inp" id="aCity" maxlength="60"></div></div>' +
      '<div class="f"><label for="aClinic">العيادة</label><input class="inp" id="aClinic" maxlength="120"></div>' +
      '<div class="f"><label for="aNotes">ملاحظات</label><input class="inp" id="aNotes" maxlength="500"></div>' +
      '<button class="btn" type="submit">ضيف للمخزن</button></form>' +
      '<datalist id="specDL">' + Array.from(new Set(leadsArr().map(function (l) { return l.specialty; }).filter(Boolean))).slice(0, 50).map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist></div></section>' +
    '<section class="panel"><div class="ph"><h2>ربط إعلانات فيسبوك (Lead Ads)</h2><p>أي حد يملا فورم الإعلان يدخل المخزن لوحده، وبياخد أولوية في التوزيع</p></div>' +
      '<ol class="steps"><li>اعمل حساب مجاني على <a href="https://www.make.com" target="_blank" rel="noopener">make.com</a> واعمل Scenario جديد.</li>' +
      '<li>أول خطوة: <b>Facebook Lead Ads → Watch Leads</b> واختار صفحة أستيرا والفورم.</li>' +
      '<li>تاني خطوة: <b>HTTP → Make a request</b> بالبيانات دي:<br>URL: <span class="code">' + esc(iu.url) + '</span><br>Method: <span class="code">POST</span> · Header: <span class="code">apikey: ' + esc(iu.key) + '</span> · Body type: <span class="code">JSON</span></li>' +
      '<li>والـ Body:<br><span class="code">{"p_token":"' + esc(s.intake_token || '…') + '","p_row":{"name":"{{full_name}}","phone":"{{phone_number}}","specialty":"{{التخصص}}","city":"{{city}}","campaign":"{{ad_name}}"}}</span></li>' +
      '<li>شغّل الـ Scenario. أي ليد جديدة هتظهر هنا مكتوب عليها "فيسبوك".</li></ol>' +
      '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn s ghost" id="cpTok">انسخ الكود السري</button><button class="btn s ghost" id="newTok">غيّر الكود السري</button><span class="note" style="align-self:center">الكود السري ده زي الباسورد، ماتبعتهوش لحد.</span></div></section>';
}
async function readFile(file) {
  if (!window.XLSX) {
    await new Promise(function (res, rej) { var s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'; s.onload = res; s.onerror = function () { rej(new Error('مش قادر أحمّل قارئ الإكسيل، جرّب تاني')); }; document.head.appendChild(s); });
  }
  var buf = await file.arrayBuffer();
  var wb = window.XLSX.read(buf, { type: 'array', cellDates: false, raw: false });
  var ws = wb.Sheets[wb.SheetNames[0]];
  var aoa = window.XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
  aoa = aoa.filter(function (r) { return r.some(function (c) { return String(c).trim(); }); });
  if (aoa.length < 2) throw new Error('الملف فاضي أو مفيهوش غير العناوين');
  var headers = aoa[0].map(function (h) { return String(h).trim(); });
  var map = {};
  FIELDS.forEach(function (f) { var i = headers.findIndex(function (h, k) { return f[2].test(h) && Object.values(map).indexOf(k) < 0; }); if (i >= 0) map[f[0]] = i; });
  if (map.phone == null) { var i = headers.findIndex(function (h, k) { return aoa.slice(1, 20).filter(function (r) { return normPhone(r[k]); }).length > 5; }); if (i >= 0) map.phone = i; }
  S.byPhone = new Set(leadsArr().map(function (l) { return l.phone_norm; }));
  IMP = { file: file.name, headers: headers, rows: aoa.slice(1), map: map, batch: file.name.replace(/\.\w+$/, '') + ' · ' + sd(Date.now()) };
}

/* ---------- reports ---------- */
function vReports() {
  var d = S.repDay || today();
  var reps = salesMembers(), byU = {};
  S.reports.filter(function (r) { return r.day === d; }).forEach(function (r) { byU[r.uid] = r; });
  var days = []; for (var i = 0; i < 14; i++) days.push(addDays(today(), -i));
  return '<section class="panel"><div class="ph"><h2>تقارير آخر اليوم</h2><span class="sp"></span>' + sel('repDay', d, days.map(function (x, i) { return [x, i === 0 ? 'النهارده' : i === 1 ? 'امبارح' : sd(x)]; })) + '</div>' +
    (reps.length ? '<div class="cards">' + reps.map(function (u) {
      var r = byU[u], c = (r && r.counts) || {}, bs = c.by_status || {};
      return '<div class="lc"><div class="top1"><span class="rep-name"><i class="av">' + esc(ini(u)) + '</i><b>' + esc(name(u)) + '</b></span>' + (r ? '<span class="chip st st-won">سلّم ' + tm(r.at) + '</span>' : '<span class="chip st st-no_answer">ماسلّمش</span>') + '</div>' +
        (r ? '<div class="frow">' + mini('اتوزع عليه', c.assigned_today) + mini('اشتغل على', c.worked) + mini('فاضل', c.pending) + mini('قفل', bs.won) + '</div>' +
          '<div class="acts">' + Object.keys(bs).map(function (k) { return stChip(k).replace('</span>', ' ' + bs[k] + '</span>'); }).join(' ') + '</div>' +
          (c.won_value ? '<div class="note">قيمة الصفقات: <b>' + fmt(c.won_value) + ' ج</b></div>' : '') +
          (r.note ? '<div class="lastnote">' + esc(r.note) + '</div>' : '')
          : '<p class="note">لسه ماسلّمش تقرير اليوم ده.</p>') + '</div>';
    }).join('') + '</div>' : '<p class="empty">مفيش سيلز لسه.</p>') + '</section>';
}

/* ---------- handover ---------- */
function vHandover() {
  var won = leadsArr().filter(function (l) { return l.status === 'won'; }).sort(function (a, b) { return new Date(b.won_at || 0) - new Date(a.won_at || 0); });
  var ready = won.filter(function (l) { return !l.client_id; }), done = won.filter(function (l) { return l.client_id; });
  var card = function (l) {
    return '<div class="lc"><div class="top1"><div><h3>' + esc(drName(l)) + '</h3><div class="meta">' + esc([l.specialty, l.clinic, l.city].filter(Boolean).join(' · ')) + '</div></div>' + (l.client_id ? '<span class="chip st st-won">عميل في الهَب</span>' : '') + '</div>' +
      '<dl class="kvs">' + kv('الباقة', l.package) + (l.deal_value ? kv('القيمة', fmt(l.deal_value) + ' ج') : '') + kv('قفلها', name(l.won_by)) + kv('إمتى', l.won_at ? sd(l.won_at) : '') + kv('ملاحظة', l.last_note) + '</dl>' +
      (l.client_id ? '<a class="btn s ghost" href="../#clients">افتح العملاء في الهَب</a>' : '<div class="acts"><button class="btn ok" data-hand="' + l.id + '">حوّلها لعميل في الهَب</button><button class="btn s ghost" data-lead-open="' + l.id + '">التفاصيل</button></div>') + '</div>';
  };
  return '<section class="panel"><div class="ph"><h2>جاهزة للتسليم</h2><p>صفقات اتقفلت ومستنية تتحول لعميل في الهَب، علشان فريق الشغل يبدأ</p></div>' +
    (ready.length ? '<div class="cards">' + ready.map(card).join('') + '</div>' : '<p class="empty">مفيش صفقات مستنية تسليم.</p>') + '</section>' +
    (done.length ? '<section class="panel"><div class="ph"><h2>اتسلمت</h2><p>' + done.length + '</p></div><div class="cards">' + done.slice(0, 30).map(card).join('') + '</div></section>' : '');
}

/* ---------- team & settings ---------- */
function vTeam() {
  var s = S.settings || {}, repRow = {}; S.reps.forEach(function (r) { repRow[r.uid] = r; });
  var reps = salesMembers();
  var pend = Object.keys(S.members).filter(function (id) { var m = S.members[id]; return m.status === 'pending' && (m.ask === 'sales' || m.kind === 'sales'); });
  return (pend.length ? '<div class="banner">فيه ' + pend.length + ' مستنيين موافقتك يدخلوا كسيلز: ' + pend.map(function (id) { return esc(name(id)); }).join('، ') + ' <a class="btn s ghost" href="../#team">وافق من صفحة الفريق</a></div>' : '') +
    '<section class="panel"><div class="ph"><h2>السيلز</h2><p>أي حد يسجّل في الهَب ويختار "سيلز" بيظهر هنا بعد ما توافق عليه</p></div>' +
    (reps.length ? '<div class="tw"><table class="t"><thead><tr><th>الاسم</th><th>شغال</th><th>أقصى عدد في اليوم</th><th>الوزن</th><th>إجازة لحد</th></tr></thead><tbody>' + reps.map(function (u) {
      var r = repRow[u] || { active: true, daily_cap: 60 };
      return '<tr style="cursor:default" data-reprow="' + esc(u) + '"><td><span class="rep-name"><i class="av">' + esc(ini(u)) + '</i>' + esc(name(u)) + '</span></td>' +
        '<td><label class="sw"><input type="checkbox" data-rf="active" ' + (r.active !== false ? 'checked' : '') + ' aria-label="شغال"><i></i></label></td>' +
        '<td><input class="inp" style="width:90px;min-height:36px" type="number" min="0" max="500" data-rf="daily_cap" value="' + (r.daily_cap != null ? r.daily_cap : 60) + '"></td>' +
        '<td><select class="sel" style="width:150px;min-height:36px" data-rf="weight_override"><option value="">تلقائي حسب الأداء</option>' + [0.5, 0.75, 1, 1.25, 1.5, 2].map(function (w) { return '<option value="' + w + '"' + (r.weight_override != null && +r.weight_override === w ? ' selected' : '') + '>×' + w + ' (ثابت)</option>'; }).join('') + '</select></td>' +
        '<td><input class="inp" style="width:160px;min-height:36px" type="date" data-rf="off_until" value="' + esc(r.off_until || '') + '"></td></tr>';
    }).join('') + '</tbody></table></div>' : '<p class="empty">مفيش سيلز لسه.</p>') + '</section>' +
    '<section class="panel"><div class="ph"><h2>قواعد التوزيع</h2></div><form id="setF" class="grid" style="gap:14px">' +
      '<div class="frow">' +
        num('per_rep', 'متوسط الداتا لكل سيلز في اليوم', s.per_rep, 1, 500) +
        num('run_hour', 'ساعة التوزيع التلقائي (٠–٢٣)', s.run_hour, 0, 23) +
        num('return_after_days', 'ترجع للمخزن لو مااتشتغلتش خلال (أيام)', s.return_after_days, 1, 14) +
        num('max_attempts', 'بعد كام "مردش" تروح لسيلز تاني', s.max_attempts, 1, 10) +
        num('max_recycles', 'أقصى عدد مرات توزيع قبل ما تتقفل', s.max_recycles, 1, 10) +
        num('perf_days', 'الأداء بيتحسب على آخر (يوم)', s.perf_days, 7, 90) +
      '</div>' +
      '<div class="f"><label for="s_wa">رسالة الواتساب الجاهزة ({name} = اسم الدكتور، {rep} = اسم السيلز)</label><textarea class="inp" id="s_wa" maxlength="600">' + esc(s.wa_template || '') + '</textarea></div>' +
      '<div><button class="btn" type="submit">احفظ</button></div></form>' +
      '<p class="note" style="margin-top:12px">الوزن التلقائي: كل سيلز بيتقارن بمعدل قفل الفريق في آخر ' + (s.perf_days || 30) + ' يوم. اللي بيقفل ضعف المتوسط بياخد لحد ×٢، واللي أقل بينزل لحد ×٠٫٥. واللي مابيسلّمش تقرير آخر اليوم بيتخصم منه لحد ١٥٪. السيلز الجديد بيبدأ بـ ×١.</p></section>';
}
function num(k, l, v, mn, mx) { return '<div class="f"><label for="s_' + k + '">' + l + '</label><input class="inp" type="number" id="s_' + k + '" min="' + mn + '" max="' + mx + '" value="' + (v != null ? v : '') + '"></div>'; }

/* =====================================================================
   SALES REP
   ===================================================================== */
var isDone = function (l) { return OUTCOMES.indexOf(l.status) >= 0; };
function mine() { return leadsArr().filter(function (l) { return l.assignee === S.uid; }); }
function myToday() { var d = today(); return mine().filter(function (l) { return l.assigned_day === d; }); }
function myFollow() { var d = today(); return mine().filter(function (l) { return PIPE.indexOf(l.status) >= 0 && (!l.next_follow || l.next_follow <= d) && l.assigned_day !== d; }); }
function leadCard(l) {
  var done = isDone(l);
  return '<article class="lc' + (done && l.status !== 'interested' && l.status !== 'meeting' ? ' done' : '') + '">' +
    '<div class="top1"><div><h3>' + esc(drName(l)) + '</h3><div class="meta">' + esc([l.specialty, l.clinic, l.city, l.area].filter(Boolean).join(' · ')) + '</div></div>' + stChip(l.status) + '</div>' +
    '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><a class="tel" href="tel:' + esc(telOf(l)) + '">' + esc(showPhone(l)) + '</a>' +
      (l.source === 'facebook' ? '<span class="chip">من إعلان فيسبوك</span>' : '') + (l.recycles ? '<span class="chip">اتجربت قبل كده</span>' : '') + (l.attempts ? '<span class="chip">مردش ' + l.attempts + ' مرة</span>' : '') +
      (l.next_follow && PIPE.indexOf(l.status) >= 0 ? '<span class="chip">' + (l.status === 'meeting' ? 'الميعاد ' : 'تابع ') + sd(l.next_follow) + '</span>' : '') + '</div>' +
    (l.notes ? '<div class="note">' + esc(l.notes) + '</div>' : '') +
    (l.last_note ? '<div class="lastnote">' + esc(l.last_note) + '</div>' : '') +
    '<div class="acts"><a class="btn" href="tel:' + esc(telOf(l)) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>اتصل</a>' +
      '<a class="btn ghost" target="_blank" rel="noopener" href="' + waLink(l) + '">واتساب</a></div>' +
    (l.status === 'won' || l.status === 'lost' || l.status === 'wrong' ? '' :
      '<div class="outs">' + OUTCOMES.map(function (k) { return '<button data-out="' + k + '" data-id="' + l.id + '" class="' + (k === 'won' ? 'won' : k === 'lost' || k === 'wrong' ? 'lost' : '') + '"' + (l.status === k ? ' aria-pressed="true" style="border-color:var(--s1)"' : '') + '>' + esc(ST[k]) + '</button>'; }).join('') + '</div>') +
  '</article>';
}
function sortCards(a, b) { var o = function (l) { return isDone(l) ? (l.status === 'interested' || l.status === 'meeting' ? 1 : 2) : 0; }; return o(a) - o(b) || (b.priority - a.priority) || new Date(a.assigned_at) - new Date(b.assigned_at); }
function vRepToday() {
  var t = myToday().sort(sortCards), pend = t.filter(function (l) { return l.status === 'assigned'; }), done = t.filter(isDone).length;
  var p = t.length ? Math.round(done / t.length * 100) : 0;
  var run = todayRun()[0];
  var hero = !t.length
    ? '<div class="hero-card"><div><h2>' + (run ? 'مفيش داتا جديدة ليك النهارده' : 'الداتا لسه ماتوزعتش') + '</h2><p>' + (run ? 'شوف المتابعات بتاعتك، أو كلّم الإدارة.' : 'التوزيع بيحصل تلقائي الصبح. لو اتأخر، كلّم الإدارة.') + '</p></div></div>'
    : pend.length
      ? '<div class="hero-card"><div class="ring" style="--p:0"><b>' + t.length + '</b></div><div style="flex:1;min-width:200px"><h2>اتوزّع عليك ' + t.length + ' رقم النهارده</h2><p>أكّد إنك استلمتهم، وابدأ كلّم. أي رقم مااتشتغلش بيرجع للمخزن ويروح لحد تاني.</p></div><button class="btn" id="recv">أكّد الاستلام</button></div>'
      : '<div class="hero-card"><div class="ring" style="--p:' + p + '"><b>' + p + '%</b></div><div style="flex:1;min-width:200px"><h2>خلصت ' + done + ' من ' + t.length + '</h2><p>' + (done === t.length ? 'عاش! متنساش تسلّم تقرير آخر اليوم.' : 'فاضل ' + (t.length - done) + ' رقم. كل رقم محتاج نتيجة.') + '</p></div>' + (done === t.length ? '<button class="btn" data-tab-go="report">سلّم التقرير</button>' : '') + '</div>';
  return hero + (t.length ? '<div class="cards">' + t.map(leadCard).join('') + '</div>' : '');
}
function vRepFollow() {
  var f = myFollow().sort(function (a, b) { return (a.next_follow || '').localeCompare(b.next_follow || '') || sortCards(a, b); });
  var upcoming = mine().filter(function (l) { return PIPE.indexOf(l.status) >= 0 && l.next_follow > today(); }).length;
  return '<div class="ph" style="margin:0"><h2 style="margin:0;font:600 18px Readex Pro">متابعات النهارده</h2><p>' + f.length + ' رقم مستنيين منك تكلمهم' + (upcoming ? ' · ' + upcoming + ' جايين بعدين' : '') + '</p></div>' +
    (f.length ? '<div class="cards">' + f.map(leadCard).join('') + '</div>' : '<p class="empty">مفيش متابعات النهارده. 👌</p>');
}
function vRepMine() {
  var all = mine(), st = S.sub;
  var groups = [['pipe', 'شغالين'], ['won', 'اتقفلت'], ['closed', 'مقفولة'], ['all', 'الكل']];
  var list = all.filter(function (l) { return st === 'all' || (st === 'won' ? l.status === 'won' : st === 'closed' ? (l.status === 'lost' || l.status === 'wrong') : ['won', 'lost', 'wrong'].indexOf(l.status) < 0); }).sort(sortCards);
  if (['pipe', 'won', 'closed', 'all'].indexOf(st) < 0) S.sub = 'pipe';
  var won = all.filter(function (l) { return l.status === 'won'; });
  return '<section class="grid g-kpi">' + kpi('معايا دلوقتي', fmt(all.filter(function (l) { return ['won', 'lost', 'wrong'].indexOf(l.status) < 0; }).length), 'رقم شغال', true) +
      kpi('مهتمين', fmt(all.filter(function (l) { return l.status === 'interested'; }).length), 'تابعهم كويس') +
      kpi('مواعيد', fmt(all.filter(function (l) { return l.status === 'meeting'; }).length), 'اجتماعات') +
      kpi('صفقات', fmt(won.length), fmt(won.reduce(function (a, l) { return a + (+l.deal_value || 0); }, 0)) + ' ج') + '</section>' +
    '<div class="subtabs" id="subtabs">' + groups.map(function (g) { return '<button data-sub="' + g[0] + '" aria-pressed="' + (S.sub === g[0]) + '">' + g[1] + '</button>'; }).join('') + '</div>' +
    (list.length ? '<div class="cards">' + list.slice(0, 120).map(leadCard).join('') + '</div>' : '<p class="empty">مفيش أرقام هنا.</p>');
}
function vRepReport() {
  var d = today(), t = myToday(), rep = S.reports.find(function (r) { return r.uid === S.uid && r.day === d; });
  var by = {}; t.filter(isDone).forEach(function (l) { by[l.status] = (by[l.status] || 0) + 1; });
  var pending = mine().filter(function (l) { return l.status === 'assigned' || l.status === 'received'; }).length;
  return '<section class="panel" style="max-width:720px"><div class="ph"><h2>تقرير ' + esc(DATEF.format(new Date())) + '</h2>' + (rep ? '<span class="chip st st-won">اتسلّم ' + tm(rep.at) + '</span>' : '') + '</div>' +
    '<div class="frow">' + mini('اتوزع عليا', t.length) + mini('اشتغلت على', t.filter(isDone).length) + mini('فاضل', pending) + mini('قفلت', by.won || 0) + '</div>' +
    '<div class="acts" style="margin-top:12px">' + Object.keys(by).map(function (k) { return stChip(k).replace('</span>', ' ' + by[k] + '</span>'); }).join(' ') + '</div>' +
    (pending ? '<div class="banner" style="margin-top:12px">فيه ' + pending + ' رقم لسه من غير نتيجة. لو مااتشتغلوش هيرجعوا للمخزن ويروحوا لحد تاني، وده بيقلل نصيبك من الداتا.</div>' : '') +
    '<div class="f" style="margin-top:12px"><label for="rNote">ملاحظاتك عن اليوم</label><textarea class="inp" id="rNote" maxlength="2000" placeholder="إيه اللي حصل؟ اعتراضات الدكاترة؟ محتاج مساعدة في حاجة؟">' + esc(rep ? rep.note : '') + '</textarea></div>' +
    '<button class="btn" id="sendRep" style="margin-top:12px">' + (rep ? 'حدّث التقرير' : 'سلّم تقرير النهارده') + '</button></section>';
}

/* ---------- outcome sheet ---------- */
function outcomeSheet(id, k) {
  var l = S.leads.get(id); if (!l) return;
  if (k === 'no_answer') return saveOutcome(id, k, {});
  var d1 = addDays(today(), 1), d2 = addDays(today(), 2);
  var body = '';
  if (k === 'follow_up' || k === 'interested') body = '<div class="f"><label for="oNext">أكلمه تاني إمتى؟</label><input class="inp" type="date" id="oNext" min="' + today() + '" value="' + (k === 'follow_up' ? d2 : d1) + '"></div>';
  if (k === 'meeting') body = '<div class="f"><label for="oNext">ميعاد الاجتماع</label><input class="inp" type="date" id="oNext" min="' + today() + '" value="' + d1 + '"></div>';
  if (k === 'won') body = '<div class="frow"><div class="f"><label for="oPkg">الباقة</label><select class="sel" id="oPkg">' + PKGS.map(function (p) { return '<option>' + p + '</option>'; }).join('') + '</select></div><div class="f"><label for="oVal">القيمة (جنيه)</label><input class="inp" type="number" min="0" id="oVal" inputmode="numeric" placeholder="مثلاً 16000"></div></div>';
  if (k === 'lost') body = '<div class="f"><label for="oReason">السبب</label><select class="sel" id="oReason">' + LOST.map(function (p) { return '<option>' + p + '</option>'; }).join('') + '</select></div>';
  if (k === 'wrong') body = '<div class="f"><label for="oReason">إيه المشكلة؟</label><select class="sel" id="oReason">' + WRONG.map(function (p) { return '<option>' + p + '</option>'; }).join('') + '</select></div>';
  openSheet('<h3>' + esc(ST[k]) + ' · ' + esc(drName(l)) + '</h3>' + body +
    '<div class="f"><label for="oNote">ملاحظة' + (k === 'interested' || k === 'meeting' ? ' (مهم: قال إيه؟)' : '') + '</label><textarea class="inp" id="oNote" maxlength="1000"></textarea></div>' +
    '<div style="display:flex;gap:8px"><button class="btn' + (k === 'won' ? ' ok' : '') + '" id="oSave" data-id="' + id + '" data-k="' + k + '" style="flex:1">سجّل</button><button class="btn ghost" data-close-sheet>إلغاء</button></div>');
}
async function saveOutcome(id, k, o) {
  var l = await S.api.rpc('sales_outcome', { p_id: id, p_status: k, p_note: o.note || '', p_next: o.next || null, p_value: o.value != null && o.value !== '' ? +o.value : null, p_package: o.pkg || '', p_reason: o.reason || '' });
  if (l && l.id) S.leads.set(l.id, l);
  toast(k === 'won' ? 'مبروك! الصفقة اتسجلت 🎉' : 'اتسجل: ' + ST[k], k === 'won' ? 'ok' : '');
  render();
  if (S.openLead === id) showLead(id, true);
}

/* =====================================================================
   APPLICANTS (careers)
   ===================================================================== */
var AST = { new: 'جديد', contacted: 'اتكلمنا', interview: 'مقابلة', accepted: 'اتقبل', rejected: 'اترفض' };
var ACLS = { new: 'assigned', contacted: 'follow_up', interview: 'meeting', accepted: 'won', rejected: 'lost' };
var JOBT = { sales: 'سيلز', designer: 'جرافيك ديزاينر', video: 'مونتير وموشن جرافيك', content: 'كاتب محتوى', social: 'سوشيال ميديا سبيشاليست', ads: 'ميديا باير', photo: 'مصور فوتو وفيديو', web: 'مطوّر مواقع' };
var jobT = function (id) { var j = (S.jobs || []).find(function (x) { return x.id === id; }); return j ? j.title : JOBT[id] || id || 'سيلز'; };
var aChip = function (s) { return '<span class="chip st st-' + ACLS[s] + '">' + esc(AST[s] || s) + '</span>'; };
var first = function (n) { return String(n || '').trim().split(/\s+/)[0] || ''; };
var aKey = function (a) { return a.key_a || a.pitch || ''; };
var aJob = function (a) { return a.job || 'sales'; };
var aWa = function (a, kind) {
  var me = name(S.uid), f = first(a.name), jt = jobT(aJob(a)), t = kind === 'accept'
    ? (aJob(a) === 'sales'
      ? 'مبروك يا ' + f + '! 🎉 اتقبلت في فريق سيلز ASTERRA ADV.\nأول خطوة: ادخل على asterraadv.com/hub واعمل "حساب جديد"، واكتب اسمك واختار "سيلز"، وابعتلي هنا أول ما تخلص علشان أفعّلك وأبعتلك التدريب.'
      : 'مبروك يا ' + f + '! 🎉 اتقبلت في فريق ASTERRA ADV كـ ' + jt + '.\nهكلمك النهارده أو بكرة علشان نتفق على تفاصيل البداية.')
    : kind === 'reject' ? 'أهلاً ' + f + '، شكراً جداً على تقديمك على وظيفة ' + jt + ' في ASTERRA ADV. للأسف مش هنقدر نكمّل دلوقتي، وهنحتفظ بطلبك لو فيه فرصة مناسبة قدّام. بالتوفيق 🙏'
    : 'أهلاً ' + f + '، معاك ' + me + ' من ASTERRA ADV بخصوص تقديمك على وظيفة ' + jt + '. ينفع نتكلم ١٠ دقايق النهارده؟ قولّي الوقت اللي يناسبك.';
  return 'https://wa.me/' + (a.phone_norm || '') + '?text=' + encodeURIComponent(t);
};
var careersUrl = function (id) { return 'https://asterraadv.com/careers/' + (id ? id + '/' : ''); };
function vApps() {
  if (S.apps === null) return '<section class="panel"><div class="ph"><h2>المتقدمين</h2></div><p class="note">لازم ملف <b>careers.sql</b> يتشغّل مرة واحدة في Supabase علشان التقديم يشتغل.</p><ol class="steps"><li>افتح <a href="https://supabase.com/dashboard/project/rgcracfaodvtpjabgukd/sql/new" target="_blank" rel="noopener">Supabase ← SQL Editor</a></li><li>افتح <a href="../careers.sql" target="_blank">الملف ده</a> وانسخه كله، والصقه هناك واضغط <b>Run</b></li><li>ارجع اعمل تحديث للصفحة</li></ol></section>';
  var all = S.apps || [], f = S.af || 'active', jf = S.aj || 'all', q = (S.aq || '').trim().toLowerCase();
  var inJob = all.filter(function (a) { return jf === 'all' || aJob(a) === jf; });
  var cnt = {}; inJob.forEach(function (a) { cnt[a.status] = (cnt[a.status] || 0) + 1; });
  var jc = {}; all.forEach(function (a) { if (['new', 'contacted', 'interview'].indexOf(a.status) >= 0) jc[aJob(a)] = (jc[aJob(a)] || 0) + 1; });
  var list = inJob.filter(function (a) {
    if (f === 'active' && (a.status === 'rejected' || a.status === 'accepted')) return false;
    if (f !== 'active' && f !== 'all' && a.status !== f) return false;
    if (q && (a.name + ' ' + a.city + ' ' + jobT(aJob(a)) + ' ' + (a.phone_norm || '')).toLowerCase().indexOf(q) < 0) return false;
    return true;
  });
  var jobs = S.jobs && S.jobs.length ? S.jobs : Object.keys(JOBT).map(function (k) { return { id: k, title: JOBT[k], open: true }; });
  var tabs = [['active', 'محتاجين متابعة', (cnt.new || 0) + (cnt.contacted || 0) + (cnt.interview || 0)], ['new', 'جديد', cnt.new || 0], ['interview', 'مقابلة', cnt.interview || 0], ['accepted', 'اتقبل', cnt.accepted || 0], ['rejected', 'اترفض', cnt.rejected || 0], ['all', 'الكل', inJob.length]];
  var nOpen = jobs.filter(function (j) { return j.open; }).length;
  return '<section class="panel"><div class="ph"><h2>المتقدمين للوظايف</h2><p>من صفحة <a href="/careers/" target="_blank" rel="noopener">asterraadv.com/careers</a></p><span class="sp"></span><button class="btn s ghost" data-cplink="">انسخ رابط كل الوظايف</button></div>' +
    '<div class="subtabs" style="margin-bottom:10px;flex-wrap:wrap"><button data-aj="all" aria-pressed="' + (jf === 'all') + '">كل الوظايف</button>' + jobs.map(function (j) { return '<button data-aj="' + esc(j.id) + '" aria-pressed="' + (jf === j.id) + '">' + esc(j.title) + (jc[j.id] ? ' <span class="num">' + jc[j.id] + '</span>' : '') + '</button>'; }).join('') + '</div>' +
    '<div class="filters" style="margin-bottom:14px"><div class="subtabs">' + tabs.map(function (t) { return '<button data-af="' + t[0] + '" aria-pressed="' + (f === t[0]) + '">' + t[1] + ' <span class="num">' + t[2] + '</span></button>'; }).join('') + '</div>' +
    '<input class="inp q" id="aq" placeholder="دوّر بالاسم أو المدينة أو الوظيفة أو الرقم" value="' + esc(S.aq || '') + '"></div>' +
    (list.length ? '<div class="cards">' + list.slice(0, 200).map(appCard).join('') + '</div>' : '<p class="empty">' + (all.length ? 'مفيش متقدمين بالفلتر ده.' : 'لسه محدش قدّم. انشر رابط التقديم على صفحاتك.') + '</p>') + '</section>' +
    '<section class="panel"><div class="ph"><h2>الوظايف المفتوحة</h2><p>' + nOpen + ' من ' + jobs.length + ' مفتوحين للتقديم. اللي تقفلها بتختفي من الصفحة ومحدش يقدر يقدّم عليها.</p></div>' +
    '<div class="tw"><table class="t"><thead><tr><th>الوظيفة</th><th>التقديم</th><th>محتاجين متابعة</th><th>الرابط</th></tr></thead><tbody>' +
    jobs.map(function (j) { return '<tr><td><b>' + esc(j.title) + '</b></td><td><span style="display:inline-flex;align-items:center;gap:10px"><label class="sw"><input type="checkbox" data-jobopen="' + esc(j.id) + '"' + (j.open ? ' checked' : '') + ' aria-label="التقديم على ' + esc(j.title) + '"><i></i></label>' + (j.open ? 'مفتوح' : 'مقفول') + '</span></td><td class="n">' + (jc[j.id] || 0) + '</td><td><a href="' + careersUrl(j.id) + '" target="_blank" rel="noopener" dir="ltr">/careers/' + esc(j.id) + '</a> <button class="btn s ghost" data-cplink="' + esc(j.id) + '">انسخ</button></td></tr>'; }).join('') +
    '</tbody></table></div></section>';
}
function stars(a, big) { var r = a.rating || 0, o = ''; for (var i = 1; i <= 5; i++) o += '<button class="star" data-rate="' + i + '" data-aid="' + a.id + '" aria-label="' + i + ' من ٥" style="background:none;border:0;cursor:pointer;padding:0 1px;font-size:' + (big ? 24 : 17) + 'px;color:' + (i <= r ? '#f5b13d' : 'var(--faint)') + '">★</button>'; return '<span>' + o + '</span>'; }
function pfUrl(u) { u = String(u || '').trim(); return /^https?:\/\//i.test(u) ? u : u ? 'https://' + u : ''; }
function appCard(a) {
  var k = aKey(a), tags = [a.exp_years, a.start_when].filter(Boolean).map(function (x) { return '<span class="chip">' + esc(x) + '</span>'; }).join(' ');
  return '<article class="lc"><div class="top1"><div><h3>' + esc(a.name) + '</h3><div class="meta">' + esc([a.age ? a.age + ' سنة' : '', a.city].filter(Boolean).join(' · ')) + '</div></div>' + aChip(a.status) + '</div>' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap"><span class="chip st st-received">' + esc(jobT(aJob(a))) + '</span> ' + tags + '</div>' +
    (k ? '<div class="lastnote">“' + esc(k.length > 220 ? k.slice(0, 220) + '…' : k) + '”</div>' : '') +
    '<div style="display:flex;align-items:center;gap:8px;justify-content:space-between">' + stars(a) + '<span class="note">' + ago(a.created_at) + '</span></div>' +
    '<div class="acts"><a class="btn s" target="_blank" rel="noopener" href="' + aWa(a) + '" data-contacted="' + a.id + '">واتساب</a>' +
    (a.portfolio ? '<a class="btn s ghost" href="' + esc(pfUrl(a.portfolio)) + '" target="_blank" rel="noopener noreferrer">الشغل ↗</a>' : '<a class="btn s ghost" href="tel:+' + esc(a.phone_norm) + '">اتصال</a>') +
    (a.cv_path ? '<button class="btn s ghost" data-cv="' + esc(a.cv_path) + '">الـ CV</button>' : '') + '<button class="btn s ghost" data-app="' + a.id + '">التفاصيل</button></div></article>';
}
function showApp(id) {
  var a = (S.apps || []).find(function (x) { return x.id === id; }); if (!a) return;
  S.openApp = id;
  var ans = Array.isArray(a.answers) ? a.answers : [];
  openDrawer('<div class="ph" style="margin:0"><h3>' + esc(a.name) + '</h3><span class="sp"></span><button class="ib" data-close aria-label="قفل">✕</button></div>' +
    '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span class="chip st st-received">' + esc(jobT(aJob(a))) + '</span>' + aChip(a.status) + stars(a, true) + '<span class="note">قدّم ' + ago(a.created_at) + '</span></div>' +
    '<div class="acts"><a class="btn s" target="_blank" rel="noopener" href="' + aWa(a) + '" data-contacted="' + a.id + '">واتساب</a><a class="btn s ghost" href="tel:+' + esc(a.phone_norm) + '">اتصال</a>' +
    (a.portfolio ? '<a class="btn s ghost" href="' + esc(pfUrl(a.portfolio)) + '" target="_blank" rel="noopener noreferrer">افتح شغله ↗</a>' : '') + (a.cv_path ? '<button class="btn s ghost" data-cv="' + esc(a.cv_path) + '">افتح الـ CV</button>' : '') + '</div>' +
    '<dl class="kvs"><dt>الموبايل</dt><dd dir="ltr" style="text-align:end">' + esc(a.phone) + '</dd>' + kv('الإيميل', a.email) + kv('السن', a.age) + kv('المحافظة', a.city) + kv('المؤهل', a.education) + kv('الإنجليزي', a.english) +
      kv('الخبرة', a.exp_years) + kv('يبدأ', a.start_when) +
      ans.map(function (x) { return kv(esc(x.q), x.a); }).join('') +
      (a.portfolio ? '<dt>الشغل</dt><dd dir="ltr" style="text-align:end;word-break:break-all"><a href="' + esc(pfUrl(a.portfolio)) + '" target="_blank" rel="noopener noreferrer">' + esc(a.portfolio) + '</a></dd>' : '') +
      kv('عرفنا منين', a.heard_from) + '</dl>' +
    '<div class="f"><label>' + esc(a.key_q || 'أول كلامه مع الدكتور') + '</label><div class="lastnote" style="color:var(--ink);white-space:pre-wrap">' + esc(aKey(a) || '—') + '</div></div>' +
    (a.why ? '<div class="f"><label>ليه عاوز يشتغل معانا</label><div class="lastnote" style="color:var(--ink);white-space:pre-wrap">' + esc(a.why) + '</div></div>' : '') +
    '<div class="f"><label for="aSt">الحالة</label><select class="sel" id="aSt">' + Object.keys(AST).map(function (k) { return '<option value="' + k + '"' + (a.status === k ? ' selected' : '') + '>' + AST[k] + '</option>'; }).join('') + '</select></div>' +
    '<div class="f"><label for="aNotes">ملاحظاتك</label><textarea class="inp" id="aNotes" maxlength="3000" placeholder="انطباعك من المكالمة أو المقابلة">' + esc(a.notes || '') + '</textarea><button class="btn s ghost" id="aSaveNotes">احفظ الملاحظات</button></div>' +
    '<div class="acts"><button class="btn ok" data-accept="' + a.id + '">' + (aJob(a) === 'sales' ? 'اقبله وابعتله خطوات التسجيل' : 'اقبله وابعتله رسالة') + '</button><button class="btn ghost" data-reject="' + a.id + '">ارفضه</button></div>' +
    '<button class="btn s bad" data-delapp="' + a.id + '" style="justify-self:start">امسح الطلب</button>');
}
async function setApp(id, patch, msg) {
  patch.reviewed_by = S.uid; patch.reviewed_at = new Date().toISOString();
  await S.api.saveApp(id, patch);
  S.apps = (S.apps || []).map(function (a) { return a.id === id ? Object.assign({}, a, patch) : a; });
  if (msg) toast(msg, 'ok');
  render(); if (S.openApp === id && !$('#drawer').hidden) showApp(id);
}
document.addEventListener('click', async function (e) {
  var t = e.target, b;
  if ((b = t.closest('[data-af]'))) { S.af = b.dataset.af; render(); return; }
  if ((b = t.closest('[data-aj]'))) { S.aj = b.dataset.aj; render(); return; }
  if ((b = t.closest('[data-cplink]'))) { var lk = careersUrl(b.dataset.cplink); try { await navigator.clipboard.writeText(lk); toast('اتنسخ: ' + lk.replace('https://', ''), 'ok'); } catch (x) { toast(lk.replace('https://', '')); } return; }
  if ((b = t.closest('[data-app]'))) { showApp(b.dataset.app); return; }
  if ((b = t.closest('[data-rate]'))) { var r = +b.dataset.rate, ap = (S.apps || []).find(function (x) { return x.id === b.dataset.aid; }); await run(null, function () { return setApp(b.dataset.aid, { rating: ap && ap.rating === r ? null : r }); }); return; }
  if ((b = t.closest('[data-cv]'))) { var w = window.open('', '_blank'); await run(b, async function () { var u = await S.api.cvUrl(b.dataset.cv); if (w) w.location = u; else location.href = u; }); return; }
  if ((b = t.closest('[data-contacted]'))) { var ca = (S.apps || []).find(function (x) { return x.id === b.dataset.contacted; }); if (ca && ca.status === 'new') setApp(ca.id, { status: 'contacted' }).catch(function () {}); return; }
  if ((b = t.closest('[data-accept]'))) { var aa = (S.apps || []).find(function (x) { return x.id === b.dataset.accept; }); window.open(aWa(aa, 'accept'), '_blank'); await run(b, function () { return setApp(aa.id, { status: 'accepted' }, 'اتقبل ✓ ابعتله الرسالة على واتساب'); }); return; }
  if ((b = t.closest('[data-reject]'))) { var ra = (S.apps || []).find(function (x) { return x.id === b.dataset.reject; }); if (!await confirmAsk('ترفض ' + ra.name + '؟ هيفتحلك واتساب برسالة اعتذار مهذبة تبعتها لو حابب.')) return; window.open(aWa(ra, 'reject'), '_blank'); await run(null, function () { return setApp(ra.id, { status: 'rejected' }, 'اتسجل إنه اترفض'); }); return; }
  if ((b = t.closest('[data-delapp]'))) { var da = (S.apps || []).find(function (x) { return x.id === b.dataset.delapp; }); if (!await confirmAsk('تمسح طلب ' + da.name + ' والـ CV بتاعه نهائي؟')) return; await run(b, async function () { await S.api.delApp(da); S.apps = S.apps.filter(function (x) { return x.id !== da.id; }); closeDrawer(); toast('اتمسح'); render(); }); return; }
  if (t.id === 'aSaveNotes') { await run(t, function () { return setApp(S.openApp, { notes: $('#aNotes').value }, 'اتحفظت'); }); return; }
});
document.addEventListener('change', async function (e) { if (e.target.dataset && e.target.dataset.jobopen) { var jid = e.target.dataset.jobopen, op = e.target.checked; await run(null, async function () { try { await S.api.setJob(jid, op); S.jobs = (S.jobs || []).map(function (j) { return j.id === jid ? Object.assign({}, j, { open: op }) : j; }); toast(jobT(jid) + ': التقديم ' + (op ? 'اتفتح' : 'اتقفل'), 'ok'); } finally { render(); } }); return; }
  if (e.target.id === 'aSt') { var v = e.target.value; await run(null, function () { return setApp(S.openApp, { status: v }, 'اتغيرت لـ ' + AST[v]); }); } });
document.addEventListener('input', function (e) { if (e.target.id === 'aq') { S.aq = e.target.value; clearTimeout(S.aqt); S.aqt = setTimeout(render, 150); } });

/* ---------- events ---------- */
document.addEventListener('click', async function (e) {
  var t = e.target, b;
  if ((b = t.closest('[data-tab-go]'))) { S.tab = b.dataset.tabGo; render(); return; }
  if ((b = t.closest('[data-sub]'))) { S.sub = b.dataset.sub; render(); return; }
  if ((b = t.closest('[data-out]'))) { var id = b.dataset.id, k = b.dataset.out; if (k === 'no_answer') run(b, function () { return saveOutcome(id, k, {}); }); else outcomeSheet(id, k); return; }
  if (t.id === 'oSave') { var g = function (s) { var el = $(s); return el ? el.value : ''; };
    var k2 = t.dataset.k, lid = t.dataset.id, vals = { note: g('#oNote'), next: g('#oNext') || null, value: g('#oVal'), pkg: g('#oPkg'), reason: g('#oReason') };
    if (k2 === 'won' && !vals.value && !await confirmAsk('مكتبتش قيمة الصفقة. تسجلها كده؟')) return outcomeSheet(lid, k2);
    var sb = $('#oSave');
    await run(sb, async function () { await saveOutcome(lid, k2, vals); closeSheet(); }); return; }
  if (t.id === 'recv') { await run(t, async function () { var n = await S.api.rpc('sales_receive'); toast('اتأكد استلام ' + n + ' رقم. بالتوفيق!', 'ok'); await refreshLeads(); }); return; }
  if (t.id === 'sendRep') { await run(t, async function () { await S.api.rpc('sales_submit_report', { p_note: $('#rNote').value }); S.reports = await S.api.reports(addDays(today(), -30)); toast('التقرير اتسلّم ✓', 'ok'); render(); }); return; }
  if (t.id === 'runNow') { if (!await confirmAsk('هتوزّع الداتا اللي في المخزن دلوقتي على السيلز المتاحين حسب أداءهم. لو ده أول توزيع النهارده، الداتا اللي ماتشتغلتش هترجع الأول للمخزن. نكمّل؟')) return;
    await run(t, async function () { var r = await S.api.rpc('sales_distribute', { p_manual: true }); toast('اتوزع ' + (r.assigned || 0) + ' رقم' + (r.returned ? ' · رجع ' + r.returned + ' للمخزن' : ''), 'ok'); await refreshAll(); }); return; }
  if ((b = t.closest('tr[data-lead]')) && !t.closest('input')) { showLead(b.dataset.lead); return; }
  if ((b = t.closest('[data-lead-open]'))) { showLead(b.dataset.leadOpen); return; }
  if ((b = t.closest('[data-hand]'))) { var hl = S.leads.get(b.dataset.hand);
    if (!await confirmAsk('هتتعمل ' + drName(hl) + ' كعميل جديد في "العملاء والباقات" في الهَب، علشان الفريق يبدأ يشتغل له. نكمّل؟')) return;
    await run(b, async function () { await S.api.rpc('sales_handover', { p_id: b.dataset.hand }); toast('اتحوّل لعميل في الهَب ✓', 'ok'); await refreshLeads(); if (S.openLead) showLead(S.openLead, true); }); return; }
  if ((b = t.closest('[data-note]'))) { var nv = $('#dNote').value.trim(); if (!nv) return; await run(b, async function () { await S.api.rpc('sales_note', { p_id: b.dataset.note, p_note: nv }); toast('اتسجلت', 'ok'); showLead(b.dataset.note, true); }); return; }
  if ((b = t.closest('[data-del1]'))) { if (!await confirmAsk('تمسح الرقم ده نهائي؟ مش هينفع يرجع.')) return; await run(b, async function () { await S.api.delLeads([b.dataset.del1]); S.leads.delete(b.dataset.del1); closeDrawer(); toast('اتمسح'); render(); }); return; }
  if (t.id === 'pPrev') { S.page--; render(); return; }
  if (t.id === 'pNext') { S.page++; render(); return; }
  if (t.id === 'bClr') { S.sel.clear(); render(); return; }
  if (t.id === 'bMove') { var to = $('#bTo').value; if (!to) return toast('اختار السيلز', 'err'); await run(t, async function () { var n = await S.api.rpc('sales_reassign', { p_ids: Array.from(S.sel), p_to: to }); toast('اتنقل ' + n + ' رقم لـ ' + name(to), 'ok'); S.sel.clear(); await refreshLeads(); }); return; }
  if (t.id === 'bPool') { await run(t, async function () { var n = await S.api.rpc('sales_reassign', { p_ids: Array.from(S.sel), p_to: null }); toast('رجع ' + n + ' رقم للمخزن', 'ok'); S.sel.clear(); await refreshLeads(); }); return; }
  if (t.id === 'bDel') { if (!await confirmAsk('تمسح ' + S.sel.size + ' رقم نهائي؟')) return; await run(t, async function () { var ids = Array.from(S.sel); for (var i = 0; i < ids.length; i += 200) await S.api.delLeads(ids.slice(i, i + 200)); ids.forEach(function (x) { S.leads.delete(x); }); S.sel.clear(); toast('اتمسحوا'); render(); }); return; }
  if (t.id === 'impCancel') { IMP = null; render(); return; }
  if (t.id === 'impGo') { await run(t, async function () {
      var rows = IMP.mapped.filter(function (o) { return normPhone(o.phone); }), tot = { inserted: 0, duplicates: 0, invalid: 0 }, batch = $('#impBatch').value.trim();
      for (var i = 0; i < rows.length; i += 1000) { var r = await S.api.rpc('sales_import', { p_rows: rows.slice(i, i + 1000), p_source: 'excel', p_batch: batch }); tot.inserted += r.inserted; tot.duplicates += r.duplicates; tot.invalid += r.invalid; }
      IMP = null; toast('اتضاف ' + fmt(tot.inserted) + ' رقم للمخزن' + (tot.duplicates ? ' · ' + tot.duplicates + ' كانوا موجودين' : ''), 'ok'); await refreshLeads(); }); return; }
  if (t.id === 'cpTok') { try { await navigator.clipboard.writeText((S.settings || {}).intake_token || ''); toast('اتنسخ', 'ok'); } catch (x) { toast('مش قادر أنسخ', 'err'); } return; }
  if (t.id === 'newTok') { if (!await confirmAsk('لو غيّرت الكود، لازم تحدّثه في Make كمان وإلا الليدز هتقف. نكمّل؟')) return; await run(t, async function () { var tok = await S.api.rpc('sales_new_token'); S.settings.intake_token = tok; toast('اتغيّر', 'ok'); render(); }); return; }
  if ((b = t.closest('tr[data-rep]'))) { S.tab = 'leads'; S.f.rep = b.dataset.rep; S.f.st = 'all'; S.page = 0; render(); return; }
});
document.addEventListener('change', async function (e) {
  var t = e.target;
  if (t.dataset.sel) { if (t.checked) S.sel.add(t.dataset.sel); else S.sel.delete(t.dataset.sel); render(); return; }
  if (t.id === 'selAll') { var rows = filtered().slice(S.page * 50, S.page * 50 + 50); rows.forEach(function (l) { if (t.checked) S.sel.add(l.id); else S.sel.delete(l.id); }); render(); return; }
  if (t.id === 'fst') { S.f.st = t.value; S.page = 0; render(); return; }
  if (t.id === 'frep') { S.f.rep = t.value; S.page = 0; render(); return; }
  if (t.id === 'fsrc') { S.f.src = t.value; S.page = 0; render(); return; }
  if (t.id === 'fspec') { S.f.spec = t.value; S.page = 0; render(); return; }
  if (t.id === 'repDay') { S.repDay = t.value; render(); return; }
  if (t.id === 'dTo') { var id = S.openLead, v = t.value; if (!v) return; await run(null, async function () { await S.api.rpc('sales_reassign', { p_ids: [id], p_to: v === '_pool' ? null : v }); toast(v === '_pool' ? 'رجعت للمخزن' : 'اتنقلت لـ ' + name(v), 'ok'); await refreshLeads(); showLead(id, true); }); return; }
  if (t.dataset.map) { IMP.map[t.dataset.map] = t.value === '' ? '' : +t.value; render(); return; }
  if (t.id === 'impBatch') { IMP.batch = t.value; return; }
  if (t.id === 'file') { var f = t.files && t.files[0]; if (f) await run(null, async function () { await readFile(f); render(); }); return; }
  var row = t.closest('[data-reprow]');
  if (row && t.dataset.rf) {
    var uid = row.dataset.reprow, cur = S.reps.find(function (r) { return r.uid === uid; }) || { uid: uid, active: true, daily_cap: 60 };
    var nv = t.type === 'checkbox' ? t.checked : t.dataset.rf === 'daily_cap' ? Math.max(0, +t.value || 0) : (t.value === '' ? null : t.dataset.rf === 'weight_override' ? +t.value : t.value);
    var upd = { uid: uid, active: cur.active !== false, daily_cap: cur.daily_cap != null ? cur.daily_cap : 60, weight_override: cur.weight_override != null ? cur.weight_override : null, off_until: cur.off_until || null };
    upd[t.dataset.rf] = nv;
    await run(null, async function () { await S.api.saveRep(upd); S.reps = S.reps.filter(function (r) { return r.uid !== uid; }).concat([upd]); toast('اتحفظ', 'ok'); });
  }
});
document.addEventListener('input', function (e) { if (e.target.id === 'fq') { S.f.q = e.target.value; S.page = 0; clearTimeout(S.qt); S.qt = setTimeout(render, 150); } });
document.addEventListener('submit', async function (e) {
  e.preventDefault();
  var f = e.target;
  if (f.id === 'addOne') {
    var ph = $('#aPhone').value; if (!normPhone(ph)) return toast('الرقم مش سليم', 'err');
    var btn = f.querySelector('button');
    await run(btn, async function () { var r = await S.api.rpc('sales_import', { p_rows: [{ name: $('#aName').value, phone: ph, specialty: $('#aSpec').value, city: $('#aCity').value, clinic: $('#aClinic').value, notes: $('#aNotes').value }], p_source: 'manual', p_batch: 'يدوي' });
      toast(r.inserted ? 'اتضاف للمخزن ✓' : 'الرقم ده موجود قبل كده', r.inserted ? 'ok' : 'err'); if (r.inserted) { f.reset(); await refreshLeads(); } });
  }
  if (f.id === 'setF') {
    var g = function (k) { return Math.round(+$('#s_' + k).value); };
    var patch = { per_rep: g('per_rep'), run_hour: Math.min(23, Math.max(0, g('run_hour'))), return_after_days: g('return_after_days'), max_attempts: g('max_attempts'), max_recycles: g('max_recycles'), perf_days: g('perf_days'), wa_template: $('#s_wa').value.slice(0, 600), updated_at: new Date().toISOString() };
    if (Object.keys(patch).some(function (k) { return typeof patch[k] === 'number' && !(patch[k] >= 0); })) return toast('فيه رقم مش مظبوط', 'err');
    await run(f.querySelector('button'), async function () { await S.api.saveSettings(patch); Object.assign(S.settings, patch); toast('اتحفظ ✓', 'ok'); });
  }
});
/* drag & drop excel */
document.addEventListener('dragover', function (e) { var d = e.target.closest && e.target.closest('#drop'); if (d) { e.preventDefault(); d.classList.add('on'); } });
document.addEventListener('dragleave', function (e) { var d = e.target.closest && e.target.closest('#drop'); if (d) d.classList.remove('on'); });
document.addEventListener('drop', async function (e) { var d = e.target.closest && e.target.closest('#drop'); if (!d) return; e.preventDefault(); var f = e.dataTransfer.files[0]; if (f) await run(null, async function () { await readFile(f); render(); }); });

function confirmAsk(msg) {
  return new Promise(function (res) {
    openSheet('<h3>متأكد؟</h3><p class="note" style="font-size:15px;color:var(--ink)">' + esc(msg) + '</p><div style="display:flex;gap:8px"><button class="btn" id="cfYes" style="flex:1">أيوه</button><button class="btn ghost" id="cfNo">لأ</button></div>');
    $('#cfYes').onclick = function () { closeSheet(); res(true); };
    $('#cfNo').onclick = function () { closeSheet(); res(false); };
    $('#sheet .dback').onclick = function () { closeSheet(); res(false); };
  });
}
async function refreshLeads() { var L = await S.api.leads(); S.leads = new Map(L.map(function (l) { return [l.id, l]; })); render(); }
async function refreshAll() { await loadAll(); render(); }

/* ---------- auth & boot ---------- */
function loginScreen(msg) {
  gate('<h1>ادخل على السيلز</h1><p>بنفس حسابك في أستيرا هَب.</p><form id="lf"><input class="inp" type="email" name="e" placeholder="الإيميل" autocomplete="username" required dir="ltr">' +
    '<input class="inp" type="password" name="p" placeholder="الباسورد" autocomplete="current-password" required dir="ltr"><div class="err" id="lerr">' + esc(msg || '') + '</div>' +
    '<button class="btn" type="submit">دخول</button><a class="btn ghost" href="../">ماعنديش حساب · سجّل من أستيرا هَب</a></form>');
  $('#lf').onsubmit = async function (e) { e.preventDefault(); e.stopPropagation(); $('#lerr').textContent = '…'; var r = await S.api.signIn(this.e.value.trim(), this.p.value); if (r.error) { $('#lerr').textContent = 'الإيميل أو الباسورد مش مظبوطين'; return; } boot(); };
}
$('#outBtn').onclick = async function () { if (S.api) await S.api.signOut(); location.reload(); };
async function boot() {
  try {
    if (!S.api) {
      if (window.__SALES_API__) S.api = window.__SALES_API__;
      else { var c = window.ASTERRA_CONFIG || {}; S.api = makeApi(window.supabase.createClient(c.url, c.anonKey)); }
    }
    var ses = await S.api.session();
    if (!ses) return loginScreen();
    S.uid = ses.user.id;
    S.members = await S.api.members();
    S.me = S.members[S.uid];
    S.mgr = await S.api.isManager();
    if (!S.mgr && !(S.me && S.me.kind === 'sales' && S.me.status === 'active')) {
      if (S.me && S.me.status === 'pending') return gate('<h1>طلبك وصل للإدارة</h1><p>أول ما الإدارة توافق عليك كسيلز، الصفحة دي هتفتحلك.</p><button class="btn" onclick="location.reload()">تحديث</button>');
      return gate('<h1>الصفحة دي للسيلز والإدارة</h1><p>حسابك مش مسجّل كسيلز.</p><a class="btn" href="../">رجوع لأستيرا هَب</a>');
    }
    $('#who').textContent = name(S.uid) + (S.mgr ? ' · الإدارة' : ' · سيلز');
    // التوزيع التلقائي: لو السيرفر ماعملوش لسه، أول من يفتح الصفحة بعد الساعة بيشغّله (مرة واحدة في اليوم)
    try { await S.api.rpc('sales_distribute', { p_manual: false }); } catch (e) { if (/sales_|function|schema cache|does not exist/.test(String(e && e.message))) throw e; }
    await loadAll();
    var saved = store('ast-sales-tab'), tabs = (S.mgr ? MTABS : RTABS).map(function (t) { return t[0]; });
    var hashTab = (location.hash || '').slice(1);
    S.tab = tabs.indexOf(hashTab) >= 0 ? hashTab : tabs.indexOf(saved) >= 0 ? saved : tabs[0];
    if (!S.mgr) { try { S.waTpl = await S.api.rpc('sales_wa_template'); } catch (e) {} }
    $('#loading').hidden = true; $('#gate').hidden = true; $('#app').hidden = false;
    render();
    S.api.subscribe(onLive);
    if (S.mgr && S.api.subscribeApps) S.api.subscribeApps(function (p) { if (!S.apps) return; if (p.eventType === 'DELETE') S.apps = S.apps.filter(function (a) { return a.id !== (p.old && p.old.id); }); else { S.apps = S.apps.filter(function (a) { return a.id !== p.new.id; }); S.apps.unshift(p.new); S.apps.sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); }); if (p.eventType === 'INSERT') toast('متقدم جديد: ' + p.new.name, 'ok'); } render(); });
    setInterval(function () { refreshLeads().catch(function () {}); }, 120000);
    setInterval(function () { if (hourNow() >= ((S.settings || {}).run_hour || 9) && !todayRun().length) S.api.rpc('sales_distribute', { p_manual: false }).then(refreshAll).catch(function () {}); }, 300000);
  } catch (e) {
    console.error(e);
    var m = String(e && (e.message || e.code) || e);
    if (/sales_|schema cache|does not exist|PGRST20/.test(m)) return gate('<h1>فاضل خطوة واحدة</h1><p>لازم ملف <b>sales.sql</b> يتشغّل مرة واحدة في Supabase.</p><ol class="steps" style="text-align:start"><li>افتح <a href="https://supabase.com/dashboard/project/rgcracfaodvtpjabgukd/sql/new" target="_blank" rel="noopener">Supabase ← SQL Editor</a></li><li>اضغط الزرار ده تنسخ الكود، والصقه هناك واضغط <b>Run</b></li><li>ارجع اعمل تحديث للصفحة</li></ol><p></p><button class="btn" id="cpSql">انسخ كود الإعداد</button>');
    gate('<h1>حصلت مشكلة</h1><p>' + esc(errMsg(e)) + '</p><button class="btn" onclick="location.reload()">جرّب تاني</button>');
  }
}
document.addEventListener('click', async function (e) { if (e.target.id === 'cpSql') { try { var t = await (await fetch('../sales.sql', { cache: 'no-store' })).text(); await navigator.clipboard.writeText(t); toast('اتنسخ ✓', 'ok'); } catch (x) { window.open('../sales.sql', '_blank'); } } });
boot();
})();
