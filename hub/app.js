{
'use strict';
/* ============ ثوابت ============ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const STAGES = [
  { id: 'new', n: 'جديد', c: '#7c8db5' },
  { id: 'brief', n: 'مراجعة البريف', c: '#8b5cf6' },
  { id: 'progress', n: 'قيد التنفيذ', c: '#1f3fe0' },
  { id: 'review', n: 'مراجعة داخلية', c: '#0ea5e9' },
  { id: 'client', n: 'عند العميل', c: '#e98500' },
  { id: 'revision', n: 'تعديلات', c: '#e0364b' },
  { id: 'done', n: 'تم التسليم', c: '#12a150' }
];
const SN = Object.fromEntries(STAGES.map((s, i) => [s.id, { ...s, i }]));
const TYPES = {
  design: { n: 'تصميم جرافيك', s: 'تصميم', i: '◆', c: '#1f3fe0', d: 2, f: [
    { k: 'platform', l: 'المنصة / الاستخدام', t: 'select', o: ['بوست انستجرام', 'ستوري', 'بوست فيسبوك', 'كاروسيل', 'مطبوعات', 'هوية بصرية'] },
    { k: 'size', l: 'المقاس', ph: '1080×1350' },
    { k: 'count', l: 'عدد التصميمات', t: 'number' },
    { k: 'copy', l: 'النص اللي على التصميم', t: 'textarea' }] },
  reel: { n: 'مونتاج وريلز', s: 'ريلز', i: '▶', c: '#d6127e', d: 4, f: [
    { k: 'duration', l: 'المدة', t: 'select', o: ['15 ثانية', '30 ثانية', '60 ثانية', '90 ثانية', 'أكتر من دقيقة'] },
    { k: 'footage', l: 'المادة الخام', t: 'select', o: ['موجودة عندنا', 'محتاجة تصوير', 'ستوك'] },
    { k: 'script', l: 'السيناريو', t: 'select', o: ['جاهز', 'نكتبه إحنا'] },
    { k: 'music', l: 'موسيقى / ستايل مرجعي', ph: 'لينك ريل مرجعي أو نوع الموسيقى' }] },
  script: { n: 'كتابة سيناريو', s: 'سيناريو', i: '✎', c: '#8b5cf6', d: 2, f: [
    { k: 'format', l: 'الشكل', t: 'select', o: ['ريل', 'بوست', 'إعلان ممول', 'بودكاست'] },
    { k: 'topic', l: 'الموضوع' },
    { k: 'tone', l: 'النبرة', t: 'select', o: ['علمي مبسط', 'ودود وقريب', 'فاخر', 'خفيف وكوميدي'] },
    { k: 'length', l: 'الطول المطلوب', ph: 'مثلاً 45 ثانية' }] },
  campaign: { n: 'حملة إعلانية', s: 'حملة', i: '◎', c: '#e98500', d: 3, f: [
    { k: 'goal', l: 'هدف الحملة', t: 'select', o: ['رسائل واتساب', 'حجوزات', 'زيارات للموقع', 'وعي بالعلامة'] },
    { k: 'budget', l: 'الميزانية (جنيه)', t: 'number' },
    { k: 'days', l: 'مدة الحملة (يوم)', t: 'number' },
    { k: 'ads', l: 'المنصة', t: 'select', o: ['ميتا (فيسبوك وانستجرام)', 'جوجل', 'تيك توك'] },
    { k: 'audience', l: 'الجمهور المستهدف', t: 'textarea' }] },
  photo: { n: 'تصوير', s: 'تصوير', i: '▣', c: '#0a8f7a', d: 7, f: [
    { k: 'shoot', l: 'نوع التصوير', t: 'select', o: ['المكان', 'الفريق', 'منتجات', 'بورتريه للدكتور', 'فيديو'] },
    { k: 'place', l: 'العنوان' },
    { k: 'date', l: 'ميعاد التصوير المقترح', t: 'date' }] },
  social: { n: 'إدارة سوشيال ميديا', s: 'سوشيال', i: '◉', c: '#00a3c4', d: 3, f: [
    { k: 'month', l: 'الشهر', ph: 'مثلاً يناير' },
    { k: 'posts', l: 'عدد البوستات', t: 'number' },
    { k: 'pages', l: 'الصفحات', ph: 'فيسبوك، انستجرام…' }] },
  web: { n: 'موقع / نظام حجز', s: 'موقع', i: '⌘', c: '#3b5bdb', d: 21, f: [
    { k: 'kind', l: 'النوع', t: 'select', o: ['موقع تعريفي', 'نظام حجز مواعيد', 'صفحة هبوط'] },
    { k: 'pages', l: 'الصفحات المطلوبة', t: 'textarea' },
    { k: 'domain', l: 'الدومين' }] },
  strategy: { n: 'استراتيجية تسويق', s: 'استراتيجية', i: '✦', c: '#5a6386', d: 5, f: [
    { k: 'period', l: 'الفترة', ph: 'ربع سنة / شهر' },
    { k: 'goals', l: 'الأهداف', t: 'textarea' }] }
};
const PRI = { urgent: { n: 'عاجل', c: '#e0364b' }, high: { n: 'مهم', c: '#e98500' }, normal: { n: 'عادي', c: '#7c8db5' } };
const KINDS = { manager: 'مسئول', team: 'فريق العمل', sales: 'سيلز', client: 'عميل' };
const TITLES = ['أكاونت مانجر', 'كونتنت كريتور', 'ديزاينر', 'مونتير', 'ميديا باير', 'فوتوجرافر'];
const roleLbl = id => { const m = S.members[id]; if (!m) return ''; return m.owner ? 'المالك' : m.kind === 'manager' ? 'مسئول' + (m.title ? ' · ' + m.title : '') : m.kind === 'client' ? 'عميل' : m.kind === 'sales' ? 'سيلز' : (m.title || 'فريق العمل'); };
const OK_COLOR = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#7c8db5';

/* ============ الحالة ============ */
const S = {
  req: {}, clients: {}, members: {}, settings: {}, names: {},
  uid: null, isMgr: false, canWrite: true, demo: false, ready: false, loadedMembers: false,
  view: '', f: { q: '', client: '', type: '', who: '', pri: '', late: false },
  sort: { k: 'deadline', d: 1 }, open: null, cal: null, viewAs: null, err: ''
};
let db = null, user = null, assets = null, sample = null, downloads = null;

/* ============ تواريخ ============ */
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => ymd(new Date());
const addDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
const pd = s => { const [a, b, c] = String(s).split('-').map(Number); return new Date(a, (b || 1) - 1, c || 1); };
const dleft = s => s ? Math.round((pd(s) - pd(today())) / 864e5) : null;
const fmtD = s => s ? pd(s).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' }) : '—';
const ago = ms => {
  if (!ms) return '';
  const m = Math.round((Date.now() - ms) / 6e4);
  if (m < 1) return 'دلوقتي'; if (m < 60) return `من ${m} د`;
  const hr = Math.round(m / 60); if (hr < 24) return `من ${hr} س`;
  const d = Math.round(hr / 24); return d < 30 ? `من ${d} يوم` : new Date(ms).toLocaleDateString('ar-EG');
};
const thisMonth = ms => { const d = new Date(ms), n = new Date(); return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth(); };

/* ============ أدوات ============ */
const nm = id => !id ? 'غير مُسند' : (S.members[id]?.name || S.names[id] || (S.members[id]?.title ? 'عضو (' + S.members[id].title + ')' : 'عضو'));
const ini = id => id ? (nm(id).replace(/^(د\.|عضو \()/, '').trim()[0] || '•') : '؟';
const freeRev = () => +S.settings.freeRev || 2;
const sla = t => +(S.settings.sla || {})[t] || TYPES[t]?.d || 3;
const role = () => {
  if (S.viewAs) return S.viewAs.role;
  if (S.isMgr) return 'manager';
  const m = S.members[S.uid];
  return m && m.status === 'active' ? (m.kind === 'manager' ? 'team' : m.kind) : null;
};
const myClient = () => S.viewAs ? S.viewAs.clientId : S.members[S.uid]?.clientId || '';
const isTeam = () => ['manager', 'team'].includes(role());
const all = () => Object.values(S.req);
const visible = () => role() === 'client' ? all().filter(r => r.clientId === myClient()) : all();
const isLate = r => r.stage !== 'done' && r.deadline && dleft(r.deadline) < 0;
const urg = r => (r.priority === 'urgent' ? -1000 : r.priority === 'high' ? -100 : 0) + (r.deadline ? dleft(r.deadline) : 999);
const teamList = () => Object.entries(S.members).filter(([, m]) => m.status === 'active' && m.kind !== 'client' && m.kind !== 'sales').map(([id]) => id);
const usage = (cid, type) => all().filter(r => r.clientId === cid && r.type === type && thisMonth(r.createdAt) && !r.cancelled).length;
const safeUrl = u => /^https:\/\//i.test(u) ? u : '';
const fileUrl = f => /^https:\/\//.test(f.url || '') ? f.url : /^[\w.~:@+-]+$/.test(f.id || '') ? '/_blob/' + f.id : '';

function toast(msg, kind = '') {
  const el = document.createElement('div');
  el.className = 'toast ' + kind; el.textContent = msg;
  $('#toasts').append(el); setTimeout(() => el.remove(), kind === 'err' ? 6000 : 3500);
}
function errMsg(e) {
  const c = e?.code;
  if (c === 'quota_exceeded') return 'المساحة المتاحة للبيانات اتملت. امسح طلبات قديمة أو ملفات.';
  if (c === 'invalid_argument') return 'مش مسموحلك تعمل التعديل ده بصلاحياتك الحالية.';
  if (c === 'resource_exhausted' || c === 'rate_limited') return 'طلبات كتير ورا بعض، استنى ثواني وجرّب تاني.';
  return 'حصلت مشكلة: ' + (e?.message || 'جرّب تاني');
}
/* لا نعيد بناء خانة المستخدم واقف فيها */
function put(el, html) {
  if (!el) return;
  const a = document.activeElement;
  if (a && el.contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) { el._p = html; return; }
  el.innerHTML = html; el._p = null;
}
document.addEventListener('focusout', () => setTimeout(() => {
  $$('[data-put]').forEach(el => { if (el._p != null && !el.contains(document.activeElement)) put(el, el._p); });
}, 0));

/* ============ طبقة البيانات ============ */
const Q = {};
function enq(k, fn) {
  const p = (Q[k] || Promise.resolve()).catch(() => {}).then(fn);
  Q[k] = p;
  return p.catch(e => { toast(errMsg(e), 'err'); return null; });
}
const api = {
  async addReq(d) {
    if (S.demo) { const id = 'd' + Date.now(); S.req[id] = { id, ...d }; renderAll(); return id; }
    const ref = db.collection('requests').doc();
    const r = await enq(ref.id, () => ref.set(d).then(() => true));
    return r ? ref.id : null;
  },
  updReq(id, p) {
    p = { ...p, updatedAt: Date.now() };
    if (S.demo) { S.req[id] = { ...S.req[id], ...p }; renderAll(); return Promise.resolve(true); }
    return enq(id, () => db.doc('requests/' + id).update(p).then(() => true));
  },
  delReq(id) {
    if (S.demo) { delete S.req[id]; renderAll(); return Promise.resolve(true); }
    return enq(id, () => db.doc('requests/' + id).delete().then(() => true));
  },
  saveClient(id, d) {
    if (S.demo) { S.clients[id] = d; renderAll(); return Promise.resolve(true); }
    return enq('c' + id, () => db.doc('clients/' + id).set(d).then(() => true));
  },
  delClient(id) {
    if (S.demo) { delete S.clients[id]; renderAll(); return Promise.resolve(true); }
    return enq('c' + id, () => db.doc('clients/' + id).delete().then(() => true));
  },
  saveMember(id, d) {
    if (S.demo) { S.members[id] = d; renderAll(); return Promise.resolve(true); }
    return enq('m' + id, () => db.doc('members/' + id).set(d).then(() => true));
  },
  delMember(id) {
    if (S.demo) { delete S.members[id]; renderAll(); return Promise.resolve(true); }
    return enq('m' + id, () => db.doc('members/' + id).delete().then(() => true));
  },
  saveSettings(d) {
    if (S.demo) { S.settings = d; renderAll(); return Promise.resolve(true); }
    return enq('settings', () => db.doc('settings/main').set(d).then(() => true));
  },
  addComment(rid, d) {
    if (S.demo) { (S.demoC[rid] ||= []).push({ id: 'c' + Date.now(), ...d }); S.cmCb?.(S.demoC[rid]); return Promise.resolve(true); }
    return enq('cm' + rid, () => db.collection('requests/' + rid + '/comments').add(d).then(() => true));
  },
  listenComments(rid, cb) {
    if (S.demo) { S.cmCb = cb; cb(S.demoC[rid] || []); return () => { S.cmCb = null; }; }
    return db.collection('requests/' + rid + '/comments').orderBy('at').limit(300).onSnapshot(
      s => cb(s.docs.map(d => ({ id: d.id, ...d.data() }))),
      () => cb(null));
  }
};
const addLog = (r, t) => [...(r.log || []), { by: S.uid || '', at: Date.now(), t }].slice(-40);

function moveStage(id, st, note) {
  const r = S.req[id]; if (!r || r.stage === st) return;
  const p = { stage: st, stageAt: Date.now(), log: addLog(r, note || `نقل الطلب إلى «${SN[st].n}»`) };
  if (st === 'revision') p.revisions = (r.revisions || 0) + 1;
  p.doneAt = st === 'done' ? Date.now() : null;
  api.updReq(id, p);
  if (st === 'revision' && p.revisions > freeRev()) toast(`دي جولة التعديل رقم ${p.revisions}، والباقة فيها ${freeRev()} بس`, 'warn');
}
function nextCode() {
  const n = all().map(r => +String(r.code || '').replace(/\D/g, '')).filter(Boolean);
  return 'AST-' + (n.length ? Math.max(...n) + 1 : 1001);
}

/* ============ القائمة العلوية ============ */
const NAV = {
  manager: [['dashboard', 'لوحة التحكم'], ['board', 'البورد'], ['mine', 'مهامي'], ['list', 'كل الطلبات'], ['calendar', 'التقويم'], ['content', 'استوديو المحتوى'], ['clients', 'العملاء والباقات'], ['team', 'الفريق والإعدادات']],
  team: [['board', 'البورد'], ['mine', 'مهامي'], ['list', 'كل الطلبات'], ['calendar', 'التقويم'], ['content', 'استوديو المحتوى']],
  client: [['portal', 'طلباتي'], ['calendar', 'المواعيد']]
};
function renderNav() {
  const r = role();
  if (r === 'sales' && !S.viewAs) { location.replace('sales/'); return; }
  $('#nav').innerHTML = (NAV[r] || []).map(([k, n]) => `<a href="#${k}" class="${S.view === k ? 'on' : ''}">${n}</a>`).join('') + (r === 'manager' && !S.viewAs ? '<a href="sales/">السيلز ↗</a><a href="sales/#apps">التوظيف ↗</a><a href="analytics/">إحصائيات الموقع ↗</a>' : '');
  $('#newBtn').hidden = !r || !S.canWrite;
  $('#q').hidden = !r || r === 'client';
  $('#bell').hidden = !r;
  const me = S.uid ? `<span>${h(nm(S.uid))}<br><small style="opacity:.75">${h(S.viewAs ? KINDS[r] : (roleLbl(S.uid) || KINDS[r] || 'زائر'))}</small></span><i class="av">${h(ini(S.uid))}</i>${S.sb ? '<button class="btn s" id="logout" style="background:transparent;color:#fff;border-color:rgb(255 255 255/.35)">خروج</button>' : ''}` : '';
  $('#me').innerHTML = me;
  renderBanners(); renderBell(); renderChatBadge();
}
function renderBanners() {
  const b = [];
  if (S.demo) b.push(`<div class="banner">وضع العرض: البيانات دي تجريبية ومش بتتحفظ. السيستم هيشتغل بحسابات وقاعدة بيانات حقيقية أول ما يتربط بـ Supabase.</div>`);
  if (S.err) b.push(`<div class="banner warn">${h(S.err)}</div>`);
  if (!S.canWrite && !S.demo) b.push(`<div class="banner warn">صلاحيتك مشاهدة بس.</div>`);
  if (S.isMgr || S.viewAs) {
    const cs = Object.entries(S.clients);
    b.push(`<div class="banner">معاينة السيستم كـ: <select id="viewAs" class="sel" style="min-height:34px;padding:2px 8px;font-size:14px;color:var(--ink)">
      <option value="">الإدارة (إنت)</option><option value="team" ${S.viewAs?.role === 'team' ? 'selected' : ''}>عضو في الفريق</option>
      ${cs.map(([id, c]) => `<option value="c:${h(id)}" ${S.viewAs?.clientId === id ? 'selected' : ''}>العميل: ${h(c.name)}</option>`).join('')}</select></div>`);
  }
  put($('#banners'), b.join(''));
  if (!$('#banners').dataset.put) $('#banners').dataset.put = '1';
}
document.addEventListener('change', e => {
  if (e.target.id !== 'viewAs') return;
  const v = e.target.value;
  S.viewAs = !v ? null : v === 'team' ? { role: 'team' } : { role: 'client', clientId: v.slice(2) };
  location.hash = ''; route(true);
});

/* ============ التنبيهات ============ */
function alerts() {
  const r = role(), out = [];
  const add = (t, list) => list.length && out.push({ t, list });
  const v = visible().filter(x => x.stage !== 'done');
  if (r === 'client') add('محتاج موافقتك', v.filter(x => x.stage === 'client'));
  if (r === 'manager') {
    add('متأخر عن ميعاده', v.filter(isLate));
    add('جديد ومحدش استلمه', v.filter(x => !x.assignee));
    add('مستني مراجعة داخلية', v.filter(x => x.stage === 'review'));
  }
  if (r === 'team' || r === 'manager') {
    const mine = v.filter(x => x.assignee === S.uid);
    add('مهامي المتأخرة', mine.filter(isLate));
    add('تسليمي النهارده', mine.filter(x => dleft(x.deadline) === 0));
    add('العميل طلب تعديل', mine.filter(x => x.stage === 'revision'));
  }
  return out;
}
function renderBell() {
  const n = alerts().reduce((a, g) => a + g.list.length, 0);
  $('#bellN').hidden = !n; $('#bellN').textContent = n;
  document.title = (n ? `(${n}) ` : '') + 'أستيرا هَب';
}
$('#bell').addEventListener('click', e => {
  e.stopPropagation();
  const old = $('.pop'); if (old) { old.remove(); return; }
  const g = alerts();
  const p = document.createElement('div'); p.className = 'pop';
  const b = $('#bell').getBoundingClientRect();
  p.style.top = (b.bottom + 8) + 'px'; p.style.left = Math.max(12, b.left - 300) + 'px';
  p.innerHTML = g.length ? g.map(x => `<h4>${h(x.t)} <span class="note">(${x.list.length})</span></h4>` + x.list.slice(0, 6).map(r =>
    `<button data-open="${h(r.id)}"><span class="type" style="--tc:${TYPES[r.type]?.c}">${TYPES[r.type]?.i}</span><span>${h(r.title)}<br><small class="note">${h(r.code)} · ${h(S.clients[r.clientId]?.name || '')}</small></span></button>`).join('')).join('')
    : '<p class="empty">مفيش حاجة مستنياك دلوقتي.</p>';
  document.body.append(p);
});
document.addEventListener('click', e => { if (!e.target.closest('.pop') && !e.target.closest('#bell')) $('.pop')?.remove(); });

/* ============ الأصوات والإشعارات ============ */
const Snd = (() => {
  let ac = null, noiseBuf = null;
  let on = true; try { on = localStorage.getItem('ah_sound') !== 'off'; } catch {}
  const ctx = () => {
    if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ac = new C(); }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  };
  const unlock = () => { if (on) ctx(); setTimeout(() => $('#sndPill')?.remove(), 50); };
  addEventListener('pointerdown', unlock, { passive: true });
  addEventListener('keydown', unlock);
  const noise = a => {
    if (noiseBuf) return noiseBuf;
    const b = a.createBuffer(1, Math.floor(a.sampleRate * 0.4), a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return noiseBuf = b;
  };
  const tone = (a, f, t, len, vol, type = 'sine') => {
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + len + 0.05);
  };
  function chime() {
    const a = on && ctx(); if (!a) return;
    const t = a.currentTime + 0.02;
    tone(a, 659.25, t, 0.5, 0.22); tone(a, 880, t + 0.12, 0.5, 0.22); tone(a, 1318.5, t + 0.24, 0.8, 0.18);
  }
  function msg() {
    const a = on && ctx(); if (!a) return;
    const t = a.currentTime + 0.02;
    tone(a, 987.77, t, 0.18, 0.2, 'triangle'); tone(a, 1318.5, t + 0.09, 0.3, 0.18, 'triangle');
  }
  function applause() {
    const a = on && ctx(); if (!a) return;
    const t0 = a.currentTime + 0.02, D = 2.8, out = a.createGain(), n = noise(a);
    out.gain.value = 0.85; out.connect(a.destination);
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(a, f, t0 + i * 0.09, 0.45, 0.16, 'triangle'));
    let t = 0.15;
    while (t < D) {
      const dens = t < 0.6 ? 20 + t * 70 : t < 2 ? 62 : Math.max(6, 62 * (1 - (t - 2) / 0.8));
      t += -Math.log(1 - Math.random()) / dens;
      if (t >= D) break;
      const s = a.createBufferSource(), bp = a.createBiquadFilter(), g = a.createGain(), st = t0 + t;
      const amp = (0.18 + Math.random() * 0.32) * (t > 2 ? 1 - (t - 2) / 0.8 * 0.8 : 1);
      s.buffer = n; bp.type = 'bandpass'; bp.frequency.value = 800 + Math.random() * 2200; bp.Q.value = 0.7 + Math.random() * 1.2;
      g.gain.setValueAtTime(0.0001, st); g.gain.exponentialRampToValueAtTime(amp, st + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, st + 0.04 + Math.random() * 0.06);
      s.connect(bp).connect(g).connect(out); s.start(st, Math.random() * 0.25, 0.12);
    }
  }
  return {
    chime, applause, msg, get on() { return on; }, get live() { return !!ac && ac.state === 'running'; }, unlock: () => ctx(),
    toggle() { on = !on; try { localStorage.setItem('ah_sound', on ? 'on' : 'off'); } catch {} if (on) { ctx(); chime(); } return on; }
  };
})();
function notify(title, body) {
  try { if (document.hidden && 'Notification' in window && Notification.permission === 'granted') new Notification(title, { body, tag: 'asterra-' + Date.now() }); } catch {}
}
function checkEvents() {
  if (!S.ready || !role()) return;
  const snap = () => new Map(all().map(x => [x.id, { st: x.stage, a: x.assignee }]));
  if (!S._seen) { S._seen = snap(); return; }
  const added = [], done = [], mine = [];
  for (const x of visible()) {
    const p = S._seen.get(x.id);
    if (!p) added.push(x);
    else {
      if (x.stage === 'done' && p.st !== 'done') done.push(x);
      if (x.assignee && x.assignee === S.uid && p.a !== S.uid && !added.includes(x)) mine.push(x);
    }
  }
  S._seen = snap();
  if (done.length) {
    Snd.applause(); confetti();
    const x = done[0], by = [...(x.log || [])].reverse().find(l => l.by)?.by;
    toast(`تم التسليم: ${x.title}${by ? (by === S.uid ? ' · برافو عليك' : ' · برافو ' + nm(by)) : ''}`, 'ok');
    notify('تم التسليم', done.map(x => x.code + ' · ' + x.title).join('\n'));
  }
  else if (added.length || mine.length) {
    Snd.chime();
    if (added.length) toast(`طلب جديد: ${added[0].title} · ${S.clients[added[0].clientId]?.name || ''}`);
    else toast(`اتسلّملك طلب: ${mine[0].title}`);
    if (added.length) notify('طلب جديد وصل', added.map(x => x.code + ' · ' + x.title + ' · ' + (S.clients[x.clientId]?.name || '')).join('\n'));
    else notify('طلب اتسلّم ليك', mine.map(x => x.code + ' · ' + x.title).join('\n'));
  }
}
function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('canvas'); c.className = 'confetti';
  const W = c.width = innerWidth, H = c.height = innerHeight, x = c.getContext('2d');
  if (!x) return;
  document.body.append(c);
  const cols = ['#1f3fe0', '#00b8f0', '#12a150', '#e98500', '#d6127e', '#ffffff'];
  const ps = Array.from({ length: 140 }, () => ({ x: W / 2 + (Math.random() - .5) * W * .3, y: H * .35, vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4, r: Math.random() * 6 + 4, c: cols[Math.floor(Math.random() * cols.length)], a: Math.random() * 6, va: (Math.random() - .5) * .3 }));
  const t0 = performance.now();
  const step = now => {
    const k = (now - t0) / 2600; x.clearRect(0, 0, W, H);
    if (k >= 1) { c.remove(); return; }
    x.globalAlpha = 1 - k * k;
    for (const p of ps) { p.vy += .35; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore(); }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function sndPill() {
  if (!Snd.on || Snd.live || $('#sndPill') || !role()) return;
  const b = document.createElement('button'); b.id = 'sndPill'; b.className = 'sndpill';
  b.textContent = 'دوس هنا علشان تشغّل أصوات التسليم والطلبات الجديدة';
  b.onclick = () => { Snd.unlock(); Snd.chime(); b.remove(); };
  document.body.append(b);
}
function renderSnd() {
  setTimeout(sndPill, 1500);
  const b = $('#sndBtn'); if (!b) return;
  b.hidden = !role();
  b.setAttribute('aria-pressed', Snd.on); b.title = Snd.on ? 'الأصوات شغالة' : 'الأصوات مقفولة';
  b.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 5 6 9H3v6h3l5 4z"/>${Snd.on ? '<path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>' : '<path d="m16 9 6 6m0-6-6 6"/>'}</svg>`;
}
document.addEventListener('click', e => {
  if (!e.target.closest('#sndBtn')) return;
  const on = Snd.toggle(); renderSnd();
  toast(on ? 'الأصوات اشتغلت: تصفيق مع كل تسليم، ونغمة مع كل طلب جديد' : 'الأصوات اتقفلت');
  if (on && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
});

/* ============ خلفية الفضاء المتحركة (صفحات التاسكات) ============ */
const Space = (() => {
  let c = null, x = null, W = 0, H = 0, stars = [], raf = 0, on = false, last = 0, shoot = null, nextShoot = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const mk = any => ({ x: (Math.random() - .5) * W * 1.8, y: (Math.random() - .5) * H * 1.8, z: any ? Math.random() * W + 1 : W, tw: Math.random() * 6.28,
    col: Math.random() < .16 ? (Math.random() < .5 ? '159,216,255' : '255,217,160') : '255,255,255' });
  function size() {
    const dpr = Math.min(1.5, devicePixelRatio || 1);
    W = innerWidth; H = innerHeight; c.width = W * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0);
    stars = Array.from({ length: Math.round(Math.min(450, W * H / 3200)) }, () => mk(true));
  }
  function nebula(t) {
    x.fillStyle = '#04071a'; x.fillRect(0, 0, W, H);
    for (const [bx, by, rgb, a] of [[.22, .3, '31,63,224', .42], [.8, .7, '0,184,240', .2], [.62, .15, '214,18,126', .13], [.1, .85, '90,60,220', .18]]) {
      const px = (bx + Math.sin(t / 21000 + bx * 9) * .06) * W, py = (by + Math.cos(t / 27000 + by * 7) * .06) * H, r = Math.max(W, H) * .5;
      const g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
      x.fillStyle = g; x.fillRect(0, 0, W, H);
    }
  }
  function draw(t) {
    const dt = Math.min(50, t - (last || t)); last = t;
    nebula(t);
    const cx = W / 2, cy = H / 2, sp = still.matches ? 0 : dt * .03, f = W * .35;
    for (const s of stars) {
      s.z -= sp;
      let px = cx + s.x * f / s.z, py = cy + s.y * f / s.z;
      if (s.z < 1 || px < -20 || px > W + 20 || py < -20 || py > H + 20) { Object.assign(s, mk(false)); continue; }
      const k = 1 - s.z / W, r = k * 2.1 + .35, al = Math.min(1, k * 1.6 + .15) * (.72 + .28 * Math.sin(s.tw + t / 450));
      x.fillStyle = `rgba(${s.col},${al})`; x.beginPath(); x.arc(px, py, r, 0, 6.283); x.fill();
    }
    if (!still.matches) {
      if (!shoot && t > nextShoot) { const a = Math.PI * (.15 + Math.random() * .2); shoot = { x: Math.random() * W * .7 + W * .3, y: Math.random() * H * .3, vx: -Math.cos(a), vy: Math.sin(a), t0: t }; }
      if (shoot) {
        const k = (t - shoot.t0) / 900;
        if (k >= 1) { shoot = null; nextShoot = t + 6000 + Math.random() * 9000; }
        else {
          const d = k * Math.max(W, H) * .45, hx = shoot.x + shoot.vx * d, hy = shoot.y + shoot.vy * d, tl = 140;
          const g = x.createLinearGradient(hx, hy, hx - shoot.vx * tl, hy - shoot.vy * tl);
          g.addColorStop(0, `rgba(255,255,255,${1 - k})`); g.addColorStop(1, 'rgba(255,255,255,0)');
          x.strokeStyle = g; x.lineWidth = 2; x.beginPath(); x.moveTo(hx, hy); x.lineTo(hx - shoot.vx * tl, hy - shoot.vy * tl); x.stroke();
        }
      }
    }
  }
  function loop(t) { if (!on) return; draw(t); if (!still.matches) raf = requestAnimationFrame(loop); }
  function start() {
    if (on) return;
    c ||= $('#space'); if (!c) return;
    x ||= c.getContext('2d'); if (!x) return;
    on = true; c.hidden = false; size(); last = 0; nextShoot = performance.now() + 3000;
    raf = requestAnimationFrame(loop);
  }
  function stop() { on = false; cancelAnimationFrame(raf); if (c) c.hidden = true; }
  addEventListener('resize', () => { if (on) { size(); if (still.matches) draw(performance.now()); } });
  document.addEventListener('visibilitychange', () => { if (!on) return; cancelAnimationFrame(raf); if (!document.hidden) { last = 0; raf = requestAnimationFrame(loop); } });
  return { set(v) { document.body.classList.toggle('space', v); v ? start() : stop(); } };
})();

/* ============ التوجيه ============ */
const VIEWS = {};
function route(force) {
  const r = role();
  if (!S.ready) return;
  checkEvents(); renderSnd();
  if (!r) { S.view = 'join'; Space.set(false); renderNav(); renderJoin(); return; }
  let v = location.hash.slice(1);
  const allowed = (NAV[r] || []).map(x => x[0]);
  if (!allowed.includes(v)) v = allowed[0];
  const changed = v !== S.view;
  S.view = v;
  Space.set(['board', 'mine'].includes(v));
  renderNav();
  if (changed || force) put($('#vt'), VIEWS[v].tools());
  if (VIEWS[v].own) { if (changed || !$('#stu')) $('#vb').innerHTML = VIEWS[v].body(); VIEWS[v].mount(); }
  else put($('#vb'), VIEWS[v].body());
  if (changed) window.scrollTo(0, 0);
}
addEventListener('hashchange', () => route());
function renderAll() {
  if (!S.ready) return;
  checkEvents(); renderSnd();
  if (S.view === 'join' && role()) { route(true); return; }
  if (S.view === 'join') { renderNav(); renderJoin(); return; }
  renderNav();
  if (VIEWS[S.view]?.own) studioRender();
  else if (VIEWS[S.view]) { put($('#vt'), VIEWS[S.view].tools()); put($('#vb'), VIEWS[S.view].body()); }
  if (S.open) renderDrawer();
}

/* ============ فلاتر ============ */
function filtersHtml() {
  const cs = Object.entries(S.clients);
  return `<div class="flt">
   <select class="sel" data-f="client" aria-label="العميل"><option value="">كل العملاء</option>${cs.map(([id, c]) => `<option value="${h(id)}" ${S.f.client === id ? 'selected' : ''}>${h(c.name)}</option>`).join('')}</select>
   <select class="sel" data-f="type" aria-label="النوع"><option value="">كل الأنواع</option>${Object.entries(TYPES).map(([k, t]) => `<option value="${k}" ${S.f.type === k ? 'selected' : ''}>${t.n}</option>`).join('')}</select>
   <select class="sel" data-f="who" aria-label="المسؤول"><option value="">كل الفريق</option><option value="none" ${S.f.who === 'none' ? 'selected' : ''}>غير مُسند</option>${teamList().map(id => `<option value="${h(id)}" ${S.f.who === id ? 'selected' : ''}>${h(nm(id))}</option>`).join('')}</select>
   <select class="sel" data-f="pri" aria-label="الأولوية"><option value="">كل الأولويات</option>${Object.entries(PRI).map(([k, p]) => `<option value="${k}" ${S.f.pri === k ? 'selected' : ''}>${p.n}</option>`).join('')}</select>
   <label class="chk"><input type="checkbox" data-f="late" ${S.f.late ? 'checked' : ''}> المتأخر بس</label>
  </div>`;
}
document.addEventListener('change', e => {
  const k = e.target.dataset?.f; if (!k) return;
  S.f[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
  put($('#vb'), VIEWS[S.view].body());
});
$('#q').addEventListener('input', e => { S.f.q = e.target.value.trim(); if (VIEWS[S.view] && !VIEWS[S.view].own) put($('#vb'), VIEWS[S.view].body()); });
function applyF(list) {
  const f = S.f, q = f.q.toLowerCase();
  return list.filter(r => (!f.client || r.clientId === f.client) && (!f.type || r.type === f.type) && (!f.pri || r.priority === f.pri)
    && (!f.who || (f.who === 'none' ? !r.assignee : r.assignee === f.who)) && (!f.late || isLate(r))
    && (!q || [r.code, r.title, S.clients[r.clientId]?.name, r.brief].join(' ').toLowerCase().includes(q)));
}

/* ============ البورد ============ */
const dlBadge = r => {
  if (!r.deadline) return '';
  const d = dleft(r.deadline);
  if (r.stage === 'done') return `<span class="dl">${fmtD(r.deadline)}</span>`;
  const cls = d < 0 ? 'late' : d === 0 ? 'today' : '';
  const t = d < 0 ? `متأخر ${-d} يوم` : d === 0 ? 'النهارده' : d === 1 ? 'بكرة' : fmtD(r.deadline);
  return `<span class="dl ${cls}">${t}</span>`;
};
const fmtMs = ms => ms ? new Date(ms).toLocaleDateString('ar-EG', { weekday: 'short', day: 'numeric', month: 'short' }) : '';
const fmtDay = d => d ? pd(d).toLocaleDateString('ar-EG', { weekday: 'short', day: 'numeric', month: 'short' }) : '';
function card(r) {
  const t = TYPES[r.type] || TYPES.design, c = S.clients[r.clientId];
  const drag = isTeam() && S.canWrite;
  const p = c ? +(c.pkg || {})[r.type] || 0 : 0, u = c ? usage(r.clientId, r.type) : 0;
  const d = r.deadline ? dleft(r.deadline) : null;
  const dlCls = r.stage === 'done' ? '' : d < 0 ? 'late' : d === 0 ? 'today' : '';
  const dlTxt = !r.deadline ? 'مفيش ميعاد' : r.stage === 'done' ? fmtDay(r.deadline) : d < 0 ? `${fmtDay(r.deadline)} · متأخر ${-d} يوم` : d === 0 ? 'النهارده' : d === 1 ? 'بكرة' : fmtDay(r.deadline);
  return `<article class="card${isLate(r) ? ' late' : ''}" style="--tc:${t.c}" ${drag ? 'draggable="true"' : ''} data-open="${h(r.id)}" tabindex="0">
   <div class="ct"><span class="type">${t.i} ${t.s}</span><i class="pri" style="--c:${PRI[r.priority]?.c || '#7c8db5'}" title="${PRI[r.priority]?.n || ''}"></i><small>${PRI[r.priority]?.n || ''}</small><span class="code">${h(r.code)}</span></div>
   <h4>${h(r.title)}</h4>
   <div class="cbr"><i class="bl" style="background:${OK_COLOR(c?.color)}">${h((c?.name || '؟').replace(/^(عيادة|مركز|د\.)\s*/, '').trim()[0] || '؟')}</i><div><b>${h(c?.name || 'بدون عميل')}</b><small>${h(c?.specialty || '')}${p ? `${c?.specialty ? ' · ' : ''}الباقة ${u}/${p} ${t.s}` : ''}</small></div></div>
   <dl class="cd">
    <div><dt>التسليم</dt><dd class="${dlCls}">${dlTxt}</dd></div>
    <div><dt>اتطلب</dt><dd>${fmtMs(r.createdAt) || '—'}</dd></div>
    <div><dt>المسؤول</dt><dd>${r.assignee ? `<i class="av">${h(ini(r.assignee))}</i>${h(nm(r.assignee))}` : '<span class="none">محدش لسه</span>'}</dd></div>
    <div><dt>استلمها</dt><dd>${r.assignee ? (fmtMs(r.assignedAt) || '—') : '—'}</dd></div>
   </dl>
   ${r.revisions || (r.files || []).length ? `<div class="cf">${r.revisions ? `<span class="rev" title="جولات التعديل">↻ ${r.revisions} تعديل</span>` : ''}${(r.files || []).length ? `<span>ملفات ${r.files.length}</span>` : ''}</div>` : ''}
  </article>`;
}
VIEWS.board = {
  tools: () => `<h1>بورد الشغل<small>اسحب الكارت من مرحلة لمرحلة، أو افتحه وغيّر حالته.</small></h1>${filtersHtml()}`,
  body() {
    const list = applyF(visible());
    const hasSample = list.some(r => r.sample);
    return (hasSample ? '<p class="sample">فيه طلبات تجريبية علشان تشوف السيستم شغال، وتقدر تمسحها من «الفريق والإعدادات».</p>' : '') +
      `<div class="board">${STAGES.map(s => {
        const items = list.filter(r => r.stage === s.id && (s.id !== 'done' || Date.now() - (r.doneAt || r.updatedAt || 0) < 30 * 864e5)).sort((a, b) => urg(a) - urg(b));
        return `<section class="col"><header><i class="dot" style="background:${s.c}"></i>${s.n}<span>${items.length}</span></header>
        <div class="drop" data-st="${s.id}">${items.map(card).join('') || '<p class="empty">فاضي</p>'}</div></section>`;
      }).join('')}</div>`;
  }
};
document.addEventListener('dragstart', e => {
  const c = e.target.closest?.('.card[draggable]'); if (!c) return;
  e.dataTransfer.setData('text/plain', c.dataset.open); e.dataTransfer.effectAllowed = 'move'; c.classList.add('drag');
});
document.addEventListener('dragend', e => e.target.closest?.('.card')?.classList.remove('drag'));
document.addEventListener('dragover', e => { const d = e.target.closest?.('.drop'); if (!d) return; e.preventDefault(); $$('.drop.over').forEach(x => x !== d && x.classList.remove('over')); d.classList.add('over'); });
document.addEventListener('dragleave', e => { const d = e.target.closest?.('.drop'); if (d && !d.contains(e.relatedTarget)) d.classList.remove('over'); });
document.addEventListener('drop', e => {
  const d = e.target.closest?.('.drop'); if (!d) return; e.preventDefault(); d.classList.remove('over');
  const id = e.dataTransfer.getData('text/plain'); if (id && S.req[id]) moveStage(id, d.dataset.st);
});

/* ============ مهامي ============ */
VIEWS.mine = {
  tools: () => `<h1>مهامي<small>الشغل المُسند ليك مترتب بالأولوية، وتحت الشغل اللي محدش استلمه لسه.</small></h1>`,
  body() {
    const v = applyF(visible()).filter(r => r.stage !== 'done');
    const mine = v.filter(r => r.assignee === S.uid);
    const g = [['متأخر', mine.filter(isLate)], ['النهارده', mine.filter(r => dleft(r.deadline) === 0)],
      ['الأسبوع ده', mine.filter(r => { const d = dleft(r.deadline); return d > 0 && d <= 7; })],
      ['بعد كده', mine.filter(r => !r.deadline || dleft(r.deadline) > 7)]];
    const pool = v.filter(r => !r.assignee).sort((a, b) => urg(a) - urg(b));
    return g.map(([t, l]) => l.length ? `<h2 class="sec">${t}<span>${l.length} طلب</span></h2><div class="rows">${l.sort((a, b) => urg(a) - urg(b)).map(row).join('')}</div>` : '').join('')
      + (mine.length ? '' : '<p class="empty">مفيش مهام مُسندة ليك دلوقتي.</p>')
      + (pool.length ? `<h2 class="sec">محدش استلمها<span>دوس «استلمها» علشان تبقى مسؤول عنها</span></h2><div class="rows">${pool.map(r => row(r, true)).join('')}</div>` : '');
  }
};
function row(r, grab) {
  const t = TYPES[r.type] || TYPES.design, c = S.clients[r.clientId], i = SN[r.stage]?.i ?? 0;
  return `<div class="row${r.stage === 'client' && role() === 'client' ? ' need' : ''}" style="--tc:${t.c}" data-open="${h(r.id)}" tabindex="0">
   <div><h4>${h(r.title)}</h4><div class="meta"><span class="type">${t.i} ${t.s}</span><span>${h(r.code)}</span>${role() !== 'client' ? `<span>${h(c?.name || '')}</span>` : ''}${dlBadge(r)}${r.revisions ? `<span class="rev">↻ ${r.revisions}</span>` : ''}</div></div>
   <div><div class="steps">${STAGES.map((s, j) => `<i class="${j < i ? 'on' : j === i ? 'cur' : ''}"></i>`).join('')}</div><small class="note">${SN[r.stage]?.n}</small></div>
   <div>${grab && S.canWrite ? `<button class="btn s p" data-grab="${h(r.id)}">استلمها</button>` : `<i class="av${r.assignee ? '' : ' none'}" title="${h(nm(r.assignee))}">${h(ini(r.assignee))}</i>`}</div>
  </div>`;
}

/* ============ كل الطلبات ============ */
const COLS = [['code', 'الكود'], ['title', 'الطلب'], ['client', 'العميل'], ['type', 'النوع'], ['stage', 'المرحلة'], ['who', 'المسؤول'], ['deadline', 'التسليم'], ['priority', 'الأولوية'], ['createdAt', 'اتطلب']];
const colVal = (r, k) => ({ client: S.clients[r.clientId]?.name || '', type: TYPES[r.type]?.n || '', stage: SN[r.stage]?.i ?? 0, who: r.assignee ? nm(r.assignee) : '', priority: { urgent: 0, high: 1, normal: 2 }[r.priority] ?? 3 }[k] ?? r[k] ?? '');
VIEWS.list = {
  tools: () => `<h1>كل الطلبات<small>دوس على عنوان العمود علشان ترتّب.</small></h1>${filtersHtml()}<button class="btn" id="csv">تصدير Excel (CSV)</button>`,
  body() {
    const { k, d } = S.sort;
    const list = applyF(visible()).sort((a, b) => { const x = colVal(a, k), y = colVal(b, k); return (x > y ? 1 : x < y ? -1 : 0) * d; });
    if (!list.length) return '<p class="empty">مفيش طلبات بالفلاتر دي.</p>';
    return `<div class="panel" style="padding:6px 10px"><table class="t stack"><thead><tr>${COLS.map(([c, n]) => `<th data-k="${c}">${n}${k === c ? (d > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}</tr></thead><tbody>
     ${list.map(r => `<tr class="click" data-open="${h(r.id)}"><td dir="ltr" style="text-align:end">${h(r.code)}</td><td><b>${h(r.title)}</b></td><td>${h(S.clients[r.clientId]?.name || '')}</td><td>${TYPES[r.type]?.s || ''}</td>
     <td><span class="pill"><i class="dot" style="background:${SN[r.stage]?.c}"></i>${SN[r.stage]?.n}</span></td><td>${h(r.assignee ? nm(r.assignee) : '—')}</td><td>${dlBadge(r)}</td><td>${PRI[r.priority]?.n || ''}</td><td>${ago(r.createdAt)}</td></tr>`).join('')}
     </tbody></table></div>`;
  }
};
document.addEventListener('click', e => {
  const th = e.target.closest('th[data-k]'); if (!th) return;
  const k = th.dataset.k; S.sort = { k, d: S.sort.k === k ? -S.sort.d : 1 }; put($('#vb'), VIEWS[S.view].body());
});
async function exportCsv() {
  const list = applyF(visible());
  const esc = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const rows = [['الكود', 'الطلب', 'العميل', 'النوع', 'المرحلة', 'المسؤول', 'ميعاد التسليم', 'الأولوية', 'جولات التعديل', 'تاريخ الطلب', 'تاريخ التسليم']]
    .concat(list.map(r => [r.code, r.title, S.clients[r.clientId]?.name, TYPES[r.type]?.n, SN[r.stage]?.n, r.assignee ? nm(r.assignee) : '', r.deadline, PRI[r.priority]?.n, r.revisions || 0,
      r.createdAt ? ymd(new Date(r.createdAt)) : '', r.doneAt ? ymd(new Date(r.doneAt)) : '']));
  const csv = '﻿' + rows.map(x => x.map(esc).join(',')).join('\n');
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `asterra-requests-${today()}.csv`; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('اتصدّر الملف', 'ok');
  } catch { try { await navigator.clipboard.writeText(csv); toast('اتنسخ الجدول، الصقه في Excel'); } catch { toast('التصدير مش متاح هنا', 'err'); } }
}

/* ============ التقويم ============ */
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const WDAYS = ['السبت', 'الحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة'];
const calSel = () => S.calDay || today();
const calSet = (day, mode) => {
  S.calDay = day; if (mode) S.calMode = mode;
  const a = document.activeElement, vb = $('#vb');
  const key = a && vb.contains(a) ? (a.id ? '#' + a.id : a.name ? `[name="${a.name}"][value="${a.value}"]` : '') : '';
  vb.innerHTML = VIEWS.calendar.body(); vb._p = null;
  if (key) $(key, vb)?.focus();
};
const calShift = (day, unit, n) => {
  const d = pd(day);
  if (unit === 'day') d.setDate(d.getDate() + n);
  else { const y = d.getFullYear() + (unit === 'year' ? n : 0), m = d.getMonth() + (unit === 'month' ? n : 0);
    const last = new Date(y, m + 1, 0).getDate(); d.setFullYear(y, m, Math.min(d.getDate(), last)); }
  return ymd(d);
};
const calChip = r => `<button class="chip${r.stage === 'done' ? ' done' : ''}" style="--tc:${TYPES[r.type]?.c}" data-open="${h(r.id)}" title="${h(r.title)} · ${h(S.clients[r.clientId]?.name || '')}">${h(r.title)}</button>`;
function monthGrid(y, m, byDay, mini) {
  const off = (new Date(y, m, 1).getDay() + 1) % 7, days = new Date(y, m + 1, 0).getDate(), sel = calSel(), cells = [];
  for (let i = 0; i < off; i++) cells.push(`<div class="d out"></div>`);
  for (let dd = 1; dd <= days; dd++) {
    const k = y + '-' + pad(m + 1) + '-' + pad(dd), list = (byDay[k] || []).sort((a, b) => urg(a) - urg(b));
    const late = list.some(isLate), cls = `d${k === today() ? ' now' : ''}${k === sel ? ' sel' : ''}${late ? ' bad' : ''}`;
    if (mini) cells.push(`<button class="${cls}" data-calday="${k}" title="${list.length ? list.length + ' تسليم' : ''}">${dd}${list.length ? `<i style="background:${late ? 'var(--red)' : 'var(--blue)'}"></i>` : ''}</button>`);
    else cells.push(`<div class="${cls}"><button class="dn" data-calday="${k}">${dd}</button>${list.slice(0, 4).map(calChip).join('')}${list.length > 4 ? `<button class="more" data-calday="${k}">+${list.length - 4} كمان</button>` : ''}</div>`);
  }
  return cells.join('');
}
VIEWS.calendar = {
  tools: () => `<h1>تقويم التسليمات<small>اختار أي سنة أو شهر أو يوم، وشوف كل الطلبات اللي تسليمها فيه.</small></h1>`,
  body() {
    const mode = S.calMode || 'month', sel = calSel(), d = pd(sel), y = d.getFullYear(), m = d.getMonth();
    const list = visible().filter(r => r.deadline);
    const byDay = {}; list.forEach(r => (byDay[r.deadline] ||= []).push(r));
    const years = new Set([new Date().getFullYear(), y]); list.forEach(r => years.add(+r.deadline.slice(0, 4)));
    const ys = [...years].filter(Boolean); const y0 = Math.min(...ys) - 1, y1 = Math.max(...ys) + 3;
    const unit = mode === 'year' ? 'year' : mode === 'day' ? 'day' : 'month';
    const label = mode === 'year' ? `سنة ${y}` : mode === 'day' ? d.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : `${MONTHS[m]} ${y}`;
    const ctr = `<div class="calbar">
      <div class="seg">${[['year', 'السنة كلها'], ['month', 'شهر'], ['day', 'يوم']].map(([k, n]) => `<label><input type="radio" name="calMode" value="${k}" ${mode === k ? 'checked' : ''}>${n}</label>`).join('')}</div>
      <select class="sel" id="calY" aria-label="السنة">${Array.from({ length: y1 - y0 + 1 }, (_, i) => y0 + i).map(v => `<option ${v === y ? 'selected' : ''}>${v}</option>`).join('')}</select>
      ${mode !== 'year' ? `<select class="sel" id="calM" aria-label="الشهر">${MONTHS.map((n, i) => `<option value="${i}" ${i === m ? 'selected' : ''}>${n}</option>`).join('')}</select>` : ''}
      <input class="inp" type="date" id="calD" value="${sel}" aria-label="روح ليوم">
      <span class="sp"></span>
      <button class="btn" data-calstep="-1" aria-label="اللي قبل">→</button><button class="btn" data-caltoday="1">النهارده</button><button class="btn" data-calstep="1" aria-label="اللي بعد">←</button>
     </div><h2 class="callabel">${label}</h2>`;
    if (mode === 'year') {
      return ctr + `<div class="yr">${MONTHS.map((n, mi) => {
        const ml = list.filter(r => r.deadline.startsWith(y + '-' + pad(mi + 1)));
        return `<section class="mm${y === new Date().getFullYear() && mi === new Date().getMonth() ? ' cur' : ''}"><header><button data-calmonth="${y}-${pad(mi + 1)}-01">${n}</button><small>${ml.length ? `${ml.length} تسليم${ml.filter(isLate).length ? ` · <b class="rev">${ml.filter(isLate).length} متأخر</b>` : ''}` : 'فاضي'}</small></header>
          <div class="mg">${['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'].map(w => `<span>${w}</span>`).join('')}${monthGrid(y, mi, byDay, true)}</div></section>`;
      }).join('')}</div>`;
    }
    if (mode === 'day') {
      const l = (byDay[sel] || []).sort((a, b) => urg(a) - urg(b));
      return ctr + (l.length ? `<div class="rows">${l.map(r => row(r)).join('')}</div>` : '<p class="empty">مفيش تسليمات في اليوم ده.</p>');
    }
    return ctr + `<div class="cal">${WDAYS.map(w => `<div class="dh">${w}</div>`).join('')}${monthGrid(y, m, byDay, false)}</div>`;
  }
};
document.addEventListener('change', e => {
  const t = e.target;
  if (t.name === 'calMode') calSet(calSel(), t.value);
  else if (t.id === 'calY') { const d = pd(calSel()); calSet(calShift(calSel(), 'year', +t.value - d.getFullYear())); }
  else if (t.id === 'calM') { const d = pd(calSel()); calSet(calShift(calSel(), 'month', +t.value - d.getMonth())); }
  else if (t.id === 'calD' && /^\d{4}-\d{2}-\d{2}$/.test(t.value)) calSet(t.value, S.calMode === 'year' ? 'day' : S.calMode);
});
document.addEventListener('click', e => {
  const t = e.target;
  const st = t.closest('[data-calstep]'); if (st) { calSet(calShift(calSel(), S.calMode === 'year' ? 'year' : S.calMode === 'day' ? 'day' : 'month', +st.dataset.calstep)); return; }
  if (t.closest('[data-caltoday]')) { calSet(today()); return; }
  const dy = t.closest('[data-calday]'); if (dy) { calSet(dy.dataset.calday, 'day'); return; }
  const mo = t.closest('[data-calmonth]'); if (mo) calSet(mo.dataset.calmonth, 'month');
});

/* ============ لوحة التحكم ============ */
const bars = (items, max) => `<div class="bars">${items.map(([l, v, c, extra]) => `<div class="bar"><span>${l}</span><span class="tr"><i style="width:${max ? Math.round(v / max * 100) : 0}%;background:${c}"></i>${extra || ''}</span><b>${v}</b></div>`).join('')}</div>`;
VIEWS.dashboard = {
  tools: () => `<h1>لوحة التحكم<small>صورة الشغل كله في لحظة: إيه اللي متأخر، مين عليه ضغط، وكل عميل استهلك قد إيه من باقته.</small></h1>`,
  body() {
    const a = all(), open = a.filter(r => r.stage !== 'done');
    const doneM = a.filter(r => r.stage === 'done' && r.doneAt && thisMonth(r.doneAt));
    const onTime = doneM.filter(r => !r.deadline || ymd(new Date(r.doneAt)) <= r.deadline).length;
    const tat = doneM.length ? (doneM.reduce((s, r) => s + (r.doneAt - r.createdAt), 0) / doneM.length / 864e5).toFixed(1) : '—';
    const late = open.filter(isLate);
    const revAvg = doneM.length ? (doneM.reduce((s, r) => s + (r.revisions || 0), 0) / doneM.length).toFixed(1) : '—';
    const byStage = STAGES.filter(s => s.id !== 'done').map(s => [s.n, open.filter(r => r.stage === s.id).length, s.c]);
    const maxS = Math.max(1, ...byStage.map(x => x[1]));
    const people = [...teamList(), ''].map(id => { const l = open.filter(r => (r.assignee || '') === id); return [id ? h(nm(id)) : 'غير مُسند', l.length, id ? '#1f3fe0' : '#7c8db5', l.filter(isLate).length]; }).filter(x => x[1] || x[0] !== 'غير مُسند');
    const maxP = Math.max(1, ...people.map(x => x[1]));
    const mT = Object.entries(TYPES).map(([k, t]) => [t.n, a.filter(r => r.type === k && thisMonth(r.createdAt)).length, t.c]).filter(x => x[1]);
    const maxT = Math.max(1, ...mT.map(x => x[1]));
    const feed = a.flatMap(r => (r.log || []).map(l => ({ ...l, r }))).sort((x, y) => y.at - x.at).slice(0, 10);
    return `<div class="kpis">
      <div class="kpi hot"><span>شغل مفتوح</span><b>${open.length}</b><span>${open.filter(r => !r.assignee).length} منهم محدش استلمه</span></div>
      <div class="kpi ${late.length ? 'bad' : ''}"><span>متأخر عن ميعاده</span><b>${late.length}</b><span>${open.filter(r => dleft(r.deadline) === 0).length} تسليم النهارده</span></div>
      <div class="kpi"><span>اتسلّم الشهر ده</span><b>${doneM.length}</b><span>${a.filter(r => thisMonth(r.createdAt)).length} طلب جديد الشهر ده</span></div>
      <div class="kpi"><span>التسليم في الميعاد</span><b>${doneM.length ? Math.round(onTime / doneM.length * 100) + '%' : '—'}</b><span>من تسليمات الشهر</span></div>
      <div class="kpi"><span>متوسط مدة التنفيذ</span><b>${tat}</b><span>يوم من الطلب للتسليم</span></div>
      <div class="kpi"><span>متوسط جولات التعديل</span><b>${revAvg}</b><span>المسموح ${freeRev()} لكل طلب</span></div>
     </div>
     <div class="grid2">
      <div class="panel"><h3>الشغل المفتوح حسب المرحلة</h3>${bars(byStage, maxS)}</div>
      <div class="panel"><h3>ضغط الشغل على الفريق</h3>${people.length ? bars(people.map(([n, v, c, l]) => [n + (l ? ` <small class="rev">(${l} متأخر)</small>` : ''), v, c]), maxP) : '<p class="empty">ضيف أعضاء الفريق من «الفريق والإعدادات».</p>'}</div>
      <div class="panel"><h3>الطلبات الجديدة الشهر ده حسب النوع</h3>${mT.length ? bars(mT, maxT) : '<p class="empty">مفيش طلبات الشهر ده لسه.</p>'}</div>
      <div class="panel"><h3>آخر الحركات</h3><div class="feed">${feed.map(f => `<div><i class="av">${h(ini(f.by))}</i><span>${h(f.t)} — <b data-open="${h(f.r.id)}" style="cursor:pointer">${h(f.r.title)}</b><small>${f.by ? h(nm(f.by)) + ' · ' : ''}${ago(f.at)}</small></span></div>`).join('') || '<p class="empty">لسه مفيش حركة.</p>'}</div></div>
     </div>
     <h2 class="sec">استهلاك باقات العملاء الشهر ده</h2>${quotaTable()}`;
  }
};
function quotaTable() {
  const cs = Object.entries(S.clients).filter(([, c]) => c.active !== false);
  if (!cs.length) return '<p class="empty">ضيف العملاء وباقاتهم من «العملاء والباقات».</p>';
  const types = Object.keys(TYPES).filter(t => cs.some(([, c]) => +(c.pkg || {})[t]));
  return `<div class="panel scroll" style="padding:6px 10px"><table class="t"><thead><tr><th>العميل</th>${types.map(t => `<th>${TYPES[t].s}</th>`).join('')}</tr></thead><tbody>${cs.map(([id, c]) =>
    `<tr><td><i class="dot" style="background:${OK_COLOR(c.color)}"></i> ${h(c.name)}</td>${types.map(t => { const p = +(c.pkg || {})[t] || 0, u = usage(id, t); return `<td>${p ? `<b style="color:${u > p ? 'var(--red)' : u === p ? 'var(--amber)' : 'inherit'}">${u}</b> / ${p}` : (u ? `<b class="rev">${u}</b> / 0` : '—')}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
}

/* ============ العملاء ============ */
const quotaBars = (cid, light) => {
  const c = S.clients[cid]; if (!c) return '';
  const items = Object.entries(TYPES).map(([k, t]) => [k, t, +(c.pkg || {})[k] || 0, usage(cid, k)]).filter(x => x[2] || x[3]);
  if (!items.length) return '<p class="note">مفيش باقة متسجلة.</p>';
  return `<div class="bars">${items.map(([k, t, p, u]) => `<div class="bar"><span>${t.s}</span><span class="tr"><i style="width:${p ? Math.min(100, Math.round(u / p * 100)) : 100}%;background:${u > p ? '#e0364b' : light ? '#00b8f0' : t.c}"></i></span><b>${u}/${p}</b></div>`).join('')}</div>`;
};
VIEWS.clients = {
  tools: () => `<h1>العملاء والباقات<small>كل عميل وباقته الشهرية، والسيستم بيحسب الاستهلاك لوحده من الطلبات.</small></h1><button class="btn p" data-client="">+ عميل جديد</button>`,
  body() {
    const cs = Object.entries(S.clients).sort((a, b) => (a[1].name || '').localeCompare(b[1].name || '', 'ar'));
    if (!cs.length) return '<p class="empty">لسه مفيش عملاء. ضيف أول عميل وباقته.</p>';
    return `<div class="cards">${cs.map(([id, c]) => {
      const open = all().filter(r => r.clientId === id && r.stage !== 'done');
      const wa = String(c.phone || '').replace(/\D/g, '');
      return `<div class="cc" style="--tc:${OK_COLOR(c.color)}"><div style="display:flex;gap:10px;align-items:flex-start"><div style="flex:1"><h3>${h(c.name)}</h3><span class="note">${h(c.specialty || '')}${c.sample ? ' · تجريبي' : ''}</span></div><button class="btn s" data-client="${h(id)}">تعديل</button></div>
       ${quotaBars(id)}
       <div class="act"><span class="pill">${open.length} طلب مفتوح</span><span class="pill">${open.filter(r => r.stage === 'client').length} مستني موافقته</span>${wa ? `<a class="pill" href="https://wa.me/${wa}" target="_blank" rel="noopener">واتساب ${h(c.phone)}</a>` : ''}</div>
       ${c.notes ? `<p class="note" style="margin:0">${h(c.notes)}</p>` : ''}</div>`;
    }).join('')}</div>`;
  }
};
function clientForm(id) {
  const c = id ? S.clients[id] : { pkg: { design: 10, reel: 8 }, color: '#1f3fe0' };
  modal(id ? 'تعديل بيانات العميل' : 'عميل جديد', `
   <div class="fg"><div class="f"><label for="cName">اسم العيادة / الشركة</label><input class="inp" id="cName" required value="${h(c.name || '')}"></div>
   <div class="f"><label for="cSpec">التخصص</label><input class="inp" id="cSpec" value="${h(c.specialty || '')}" placeholder="جلدية، أسنان…"></div>
   <div class="f"><label for="cPhone">واتساب (بكود الدولة)</label><input class="inp" id="cPhone" dir="ltr" inputmode="tel" value="${h(c.phone || '')}" placeholder="2010xxxxxxxx"></div>
   <div class="f"><label for="cColor">لون مميز</label><input class="inp" id="cColor" type="color" value="${OK_COLOR(c.color)}" style="padding:4px;height:44px"></div></div>
   <div class="f"><span>الباقة الشهرية (عدد كل نوع)</span><div class="fg">${Object.entries(TYPES).map(([k, t]) => `<label class="f" style="font-weight:500"><small>${t.n}</small><input class="inp" type="number" min="0" data-pk="${k}" value="${+(c.pkg || {})[k] || 0}"></label>`).join('')}</div></div>
   <div class="f"><label for="cNotes">ملاحظات للفريق</label><textarea class="inp" id="cNotes" placeholder="ستايل العميل، ممنوعات، ألوان…">${h(c.notes || '')}</textarea></div>`,
    [id ? `<button class="btn r" data-delclient="${h(id)}">مسح العميل</button>` : '', '<button class="btn p" id="cSave">حفظ</button>'],
    m => {
      $('#cSave', m).onclick = async () => {
        const name = $('#cName', m).value.trim(); if (!name) return toast('اكتب اسم العميل', 'err');
        const pkg = {}; $$('[data-pk]', m).forEach(i => pkg[i.dataset.pk] = Math.max(0, +i.value || 0));
        const nid = id || 'c' + Date.now().toString(36);
        const ok = await api.saveClient(nid, { ...c, name, specialty: $('#cSpec', m).value.trim(), phone: $('#cPhone', m).value.replace(/[^\d]/g, ''), color: OK_COLOR($('#cColor', m).value), pkg, notes: $('#cNotes', m).value.trim(), active: true });
        if (ok) { closeModal(); toast('اتحفظ العميل', 'ok'); }
      };
      const d = $('[data-delclient]', m);
      if (d) d.onclick = async () => {
        const n = all().filter(r => r.clientId === id).length;
        if (await ask(`تمسح «${c.name}»؟${n ? ` طلباته (${n}) هتفضل موجودة بس من غير اسم عميل.` : ''}`, 'امسح')) { await api.delClient(id); closeModal(); }
      };
    });
}

/* ============ الفريق والإعدادات ============ */
VIEWS.team = {
  tools: () => `<h1>الفريق والإعدادات<small>وافق على الأعضاء الجداد، حدد مين فريق ومين عميل، وظبّط قواعد الشغل.</small></h1>`,
  body() {
    const ms = Object.entries(S.members);
    const pend = ms.filter(([, m]) => m.status !== 'active');
    const act = ms.filter(([, m]) => m.status === 'active');
    const cs = Object.entries(S.clients);
    const cSel = (id, m) => `<select class="sel" data-mclient="${h(id)}" ${m.kind !== 'client' ? 'hidden' : ''}><option value="">اختار العميل</option>${cs.map(([cid, c]) => `<option value="${h(cid)}" ${m.clientId === cid ? 'selected' : ''}>${h(c.name)}</option>`).join('')}</select>`;
    const canM = (id, m) => id !== S.uid && !m.owner && (S.isOwner || m.kind !== 'manager');
    const kSel = (id, m) => !canM(id, m) ? `<span class="pill">${h(m.owner ? 'المالك' : KINDS[m.kind] || '')}</span>` : `<select class="sel" data-mkind="${h(id)}">${Object.entries(KINDS).filter(([k]) => S.isOwner || k !== 'manager').map(([k, n]) => `<option value="${k}" ${(m.ask === 'sales' && m.kind === 'team' ? 'sales' : m.kind) === k ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
    const tSel = (id, m) => !canM(id, m) ? h(m.title || '—') : `<select class="sel" data-mtitle="${h(id)}"><option value="">—</option>${[...new Set([...TITLES, m.title].filter(Boolean))].map(t => `<option ${m.title === t ? 'selected' : ''}>${h(t)}</option>`).join('')}</select>`;
    const sampleN = all().filter(r => r.sample).length + Object.values(S.clients).filter(c => c.sample).length;
    const s = S.settings;
    return `${pend.length ? `<h2 class="sec">مستنيين موافقتك<span>${pend.length}</span></h2><div class="rows">${pend.map(([id, m]) => `<div class="row" style="cursor:default;grid-template-columns:1fr auto auto auto"><div><h4>${h(nm(id))}</h4><div class="meta">طلب ينضم كـ ${m.ask === 'sales' ? 'سيلز' : KINDS[m.kind] || ''}${m.title ? ' · ' + h(m.title) : ''} · ${ago(m.at)}</div></div>${kSel(id, m)}${cSel(id, m)}<div class="act"><button class="btn g s" data-approve="${h(id)}">وافق</button><button class="btn r s" data-rm="${h(id)}">ارفض</button></div></div>`).join('')}</div>` : ''}
     <h2 class="sec">الأعضاء<span>${act.length}</span></h2>
     ${act.length ? `<div class="panel" style="padding:6px 10px"><table class="t stack"><thead><tr><th>الاسم</th><th>النوع</th><th>المسمى / العميل</th><th>مفتوح عليه</th><th></th></tr></thead><tbody>${act.sort((a, b) => (b[1].owner ? 2 : b[1].kind === 'manager' ? 1 : 0) - (a[1].owner ? 2 : a[1].kind === 'manager' ? 1 : 0)).map(([id, m]) => `<tr><td><i class="av">${h(ini(id))}</i> ${h(nm(id))}${id === S.uid ? ' (إنت)' : ''}</td><td>${kSel(id, m)}</td><td>${m.kind === 'client' ? (canM(id, m) ? cSel(id, m) : h(S.clients[m.clientId]?.name || '—')) : tSel(id, m)}</td><td>${all().filter(r => r.assignee === id && r.stage !== 'done').length}</td><td>${canM(id, m) ? `<button class="btn r s" data-rm="${h(id)}">شيله</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">لسه محدش انضم.</p>'}
     <div class="hint" style="margin-top:12px"><b>الأدوار:</b> <b>المالك</b> محدش يقدر يغيّر صلاحياته أو يشيله. <b>المسئول</b> بيوافق على الأعضاء ويشيلهم، ويعدّل العملاء والباقات، ويمسح الطلبات والخطط، لكن ما يقدرش يلمس المالك أو أي مسئول تاني. الترقية لمسئول للمالك بس.</div>
     <div class="hint" style="margin-top:8px"><b>إزاي تضيف حد؟</b> ابعتله لينك السيستم، يعمل حساب بإيميله ويختار هو فريق ولا عميل، والطلب هيظهرلك هنا توافق عليه. العميل بيشوف طلبات عيادته بس، والحماية دي على مستوى قاعدة البيانات نفسها.</div>
     <div class="grid2" style="margin-top:16px">
      <div class="panel"><h3>قواعد الشغل</h3><div class="mbody" style="padding:0">
       <div class="f"><label for="sRev">جولات التعديل المجانية لكل طلب</label><input class="inp" id="sRev" type="number" min="0" value="${freeRev()}"></div>
       <div class="f"><span>مدة التنفيذ الافتراضية (أيام) — بتتحسب منها مواعيد التسليم</span><div class="fg">${Object.entries(TYPES).map(([k, t]) => `<label class="f" style="font-weight:500"><small>${t.n}</small><input class="inp" type="number" min="1" data-sla="${k}" value="${sla(k)}"></label>`).join('')}</div></div>
       <button class="btn p" id="sSave">حفظ الإعدادات</button></div></div>
      <div class="panel"><h3>البيانات التجريبية</h3><p class="note">${sampleN ? `فيه ${sampleN} عنصر تجريبي (طلبات وعملاء) علشان تجرب السيستم. أول ما تبدأ شغل حقيقي امسحهم.` : 'مفيش بيانات تجريبية.'}</p>${sampleN ? '<button class="btn r" id="clearSample">امسح البيانات التجريبية</button>' : ''}
       <h3 style="margin-top:20px">نسخة احتياطية</h3><p class="note">صدّر كل الطلبات كملف CSV يتفتح على Excel.</p><button class="btn" id="csv">تصدير الطلبات</button></div>
     </div>`;
  }
};
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.dataset.mkind) {
    const id = t.dataset.mkind, m = S.members[id];
    await api.saveMember(id, { ...m, kind: t.value, clientId: t.value === 'client' ? m.clientId || '' : '' });
  } else if (t.dataset.mtitle) {
    const id = t.dataset.mtitle; await api.saveMember(id, { ...S.members[id], title: t.value });
  } else if (t.dataset.mclient) {
    const id = t.dataset.mclient; await api.saveMember(id, { ...S.members[id], clientId: t.value });
  }
});

/* ============ بوابة العميل ============ */
VIEWS.portal = {
  tools: () => '',
  body() {
    const cid = myClient(), c = S.clients[cid];
    if (!c) return `<div class="join"><h2>حسابك لسه مش مربوط بعيادة</h2><p class="note">فريق أستيرا هيربط حسابك ببيانات عيادتك قريب، وبعدها هتقدر تطلب الشغل وتتابعه من هنا.</p></div>`;
    const mine = visible().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    const need = mine.filter(r => r.stage === 'client');
    const open = mine.filter(r => r.stage !== 'done' && r.stage !== 'client');
    const done = mine.filter(r => r.stage === 'done');
    return `<section class="hero"><div style="position:relative;z-index:1"><span class="note" style="color:#bfe9ff">أهلاً بيك في بوابة أستيرا</span><h1>${h(c.name)}</h1><p>اطلب أي شغل في دقيقة، تابع كل طلب خطوة بخطوة، ووافق على التسليمات أو اطلب تعديل من نفس المكان.</p>${S.canWrite ? '<button class="newb" data-new="1">+ اطلب شغل جديد</button>' : ''}</div>
      <div class="quota"><b>باقتك الشهر ده</b>${quotaBars(cid, true)}</div></section>
      ${need.length ? `<h2 class="sec">محتاج موافقتك<span>راجع التسليم ووافق أو اطلب تعديل</span></h2><div class="rows">${need.map(r => row(r)).join('')}</div>` : ''}
      <h2 class="sec">شغال عليه دلوقتي<span>${open.length}</span></h2><div class="rows">${open.map(r => row(r)).join('') || '<p class="empty">مفيش طلبات مفتوحة.</p>'}</div>
      ${done.length ? `<h2 class="sec">اتسلّم<span>${done.length}</span></h2><div class="rows">${done.slice(0, 20).map(r => row(r)).join('')}</div>` : ''}`;
  }
};

/* ============ الانضمام ============ */
function renderJoin() {
  put($('#vt'), '');
  const m = S.members[S.uid];
  if (!S.uid) { put($('#vb'), `<div class="join"><h2>سجّل دخولك الأول</h2><p class="note">علشان تستخدم السيستم لازم تدخل بحسابك.</p></div>`); return; }
  if (m && m.status !== 'active') { put($('#vb'), `<div class="join"><h2>طلبك وصل للإدارة</h2><p class="note">أول ما حد من إدارة أستيرا يوافق، السيستم هيفتحلك لوحده. مش محتاج تعمل ريفريش.</p></div>`); return; }
  put($('#vb'), `<form class="join" id="joinF"><div style="display:flex;gap:12px;align-items:center"><svg width="48" height="48" viewBox="0 0 40 40"><rect width="40" height="40" rx="10" fill="#1f3fe0"/><path d="M20 7.5 32 32h-6.2L20 19.4 14.2 32H8z" fill="#fff"/><circle cx="20" cy="27.6" r="2.7" fill="#00b8f0"/></svg><div><h2>أهلاً بيك في أستيرا هَب</h2><span class="note">قولنا إنت مين علشان نفتحلك الشاشة المناسبة.</span></div></div>
   <div class="f"><label for="jName">اسمك</label><input class="inp" id="jName" maxlength="60" placeholder="الاسم اللي هيظهر للفريق"></div>
   <div class="opts">${S.isMgr || !Object.keys(S.members).length ? '<label class="opt"><input type="radio" name="k" value="manager" checked><span><b>من إدارة أستيرا</b><br><small class="note">توزيع الشغل، العملاء، الباقات، والتقارير.</small></span></label>' : ''}
    <label class="opt"><input type="radio" name="k" value="team" ${S.isMgr || !Object.keys(S.members).length ? '' : 'checked'}><span><b>في فريق أستيرا</b><br><small class="note">مصمم، مونتير، كاتب محتوى، ميديا باير…</small></span></label>
    <label class="opt"><input type="radio" name="k" value="sales"><span><b>سيلز</b><br><small class="note">بتكلم الدكاترة وبتقفل صفقات لأستيرا.</small></span></label>
    <label class="opt"><input type="radio" name="k" value="client"><span><b>عميل</b><br><small class="note">عيادة أو شركة بتطلب شغل من أستيرا.</small></span></label></div>
   <div class="f" id="jTitleW"><label for="jTitle">المسمى الوظيفي</label><input class="inp" id="jTitle" list="titlesDL" placeholder="مثلاً: ديزاينر"><datalist id="titlesDL">${TITLES.map(t => `<option value="${t}">`).join('')}</datalist></div>
   <div class="f" id="jClientW" hidden><label for="jClient">اسم العيادة / الشركة</label><input class="inp" id="jClient" placeholder="هنربطه ببيانات عيادتك"></div>
   <button class="btn p" type="submit">ادخل</button></form>`);
}
document.addEventListener('change', e => {
  if (e.target.name !== 'k') return;
  $('#jClientW').hidden = e.target.value !== 'client'; $('#jTitleW').hidden = e.target.value === 'client' || e.target.value === 'sales';
});
document.addEventListener('submit', async e => {
  if (e.target.id !== 'joinF') return;
  e.preventDefault();
  const kRaw = $('input[name=k]:checked').value, k = kRaw === 'sales' ? 'team' : kRaw;
  const name = $('#jName').value.trim().slice(0, 60);
  if (!name) { toast('اكتب اسمك', 'err'); $('#jName').focus(); return; }
  const boot = S.isMgr || !Object.keys(S.members).length;
  const d = { name, kind: k, title: k === 'client' ? '' : kRaw === 'sales' ? 'سيلز' : $('#jTitle').value.trim().slice(0, 60), ask: kRaw === 'sales' ? 'sales' : '', clientId: '', clientHint: k === 'client' ? $('#jClient').value.trim().slice(0, 80) : '', status: boot && k === 'manager' ? 'active' : 'pending', at: Date.now() };
  if (boot && k === 'manager') { d.owner = true; d.title = d.title || 'المالك'; }
  if (k === 'client') { const hit = Object.entries(S.clients).find(([, c]) => c.name === d.clientHint); if (hit) d.clientId = hit[0]; }
  await api.saveMember(S.uid, d);
});


/* ============ شات الفريق جوه كل طلب ============ */
const CH = { rid: '', msgs: [], unsub: null, readT: 0, seen: null };
const staffId = id => id && S.members[id] && !['client', 'sales'].includes(S.members[id].kind);
const chatMembers = rid => { const r = S.req[rid] || {}, c = S.chats?.[rid] || {}; return [...new Set([...(c.members || []), r.assignee, r.createdBy].filter(staffId))]; };
const inChat = rid => isTeam() && !S.viewAs && chatMembers(rid).includes(S.uid);
const canChat = rid => inChat(rid) || (S.isOwner && !S.viewAs);
const unreadChat = rid => { const c = S.chats?.[rid]; return !!c && inChat(rid) && c.lastBy !== S.uid && (c.lastAt || 0) > (S.reads?.[rid] || 0); };
function subscribeChat() {
  if (S.chatSub) return; S.chatSub = true; S.chats = {}; S.reads = {};
  store().collection('chats').onSnapshot(s => {
    const prev = CH.seen; S.chats = Object.fromEntries(s.docs.map(d => [d.id, d.data()]));
    CH.seen = Object.fromEntries(Object.entries(S.chats).map(([k, c]) => [k, c.lastAt || 0]));
    if (prev) chatEvents(prev);
    renderChatBadge(); if (S.open) renderChatHead();
  }, () => {});
  store().collection('reads').onSnapshot(s => { const d = s.docs.find(x => x.id === S.uid); if (d) S.reads = { ...d.data(), ...S.reads }; renderChatBadge(); }, () => {});
}
function chatEvents(prev) {
  for (const [rid, c] of Object.entries(S.chats)) {
    if ((c.lastAt || 0) <= (prev[rid] || 0) || c.lastBy === S.uid || !inChat(rid)) continue;
    const here = S.open === rid && S.dTab === 'team' && !document.hidden;
    if (here) { markRead(rid, c.lastAt); continue; }
    Snd.msg();
    toast(`${nm(c.lastBy)} · ${c.code || ''}: ${(c.lastText || '').slice(0, 80)}`);
    notify(`رسالة من ${nm(c.lastBy)} · ${c.code || ''}`, c.lastText || '');
  }
}
function markRead(rid, at) {
  if (!S.uid || !rid) return;
  S.reads = { ...(S.reads || {}), [rid]: Math.max(at || Date.now(), S.reads?.[rid] || 0) };
  renderChatBadge();
  clearTimeout(CH.readT); CH.readT = setTimeout(() => sSet('reads/' + S.uid, S.reads), 800);
}
function renderChatBadge() {
  const b = $('#chatBtn'); if (!b) return;
  b.hidden = !isTeam() || !!S.viewAs;
  const n = Object.keys(S.chats || {}).filter(unreadChat).length;
  $('#chatN').hidden = !n; $('#chatN').textContent = n;
  const tn = $('#dTabN'); if (tn) { const u = S.open && unreadChat(S.open); tn.hidden = !u; tn.textContent = u ? 'جديد' : ''; }
}
function openChat(rid) {
  CH.unsub?.(); CH.unsub = null; CH.msgs = []; CH.rid = rid;
  applyTab();
  if (!isTeam()) return;
  renderChatHead(); renderChat();
  if (!canChat(rid)) return;
  CH.unsub = store().collection('chats/' + rid + '/msgs').onSnapshot(s => {
    if (CH.rid !== rid) return;
    CH.msgs = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.at || 0) - (b.at || 0));
    renderChat();
    if (S.dTab === 'team' && !document.hidden && CH.msgs.length) markRead(rid, CH.msgs.at(-1).at);
  }, () => { $('#chatList').innerHTML = '<p class="note">مش قادر أحمّل الرسايل دلوقتي.</p>'; });
}
function applyTab() {
  const team = isTeam();
  $('#dTabs').hidden = !team;
  $('#paneTeam').hidden = !team || S.dTab !== 'team';
  $('#paneClient').hidden = team && S.dTab === 'team';
  $$('#dTabs [data-dtab]').forEach(b => b.setAttribute('aria-selected', b.dataset.dtab === S.dTab));
}
function renderChatHead() {
  const rid = S.open; if (!rid || !$('#chatHd')) return;
  const mem = chatMembers(rid), others = Object.entries(S.members).filter(([id, m]) => m.status === 'active' && m.kind !== 'client' && m.kind !== 'sales' && !mem.includes(id));
  put($('#chatHd'), `<div class="chat-hd"><div class="ppl">${mem.map(id => `<span class="pill" title="${h(roleLbl(id))}"><i class="av">${h(ini(id))}</i>${h(nm(id))}<small>${h(roleLbl(id))}</small></span>`).join('') || '<span class="note">لسه محدش في المحادثة. المسؤول عن الطلب واللي عمله بيدخلوا لوحدهم.</span>'}</div>
   ${canChat(rid) && others.length && S.canWrite ? `<select class="sel" id="chatAdd" aria-label="ضيف حد للمحادثة"><option value="">+ ضيف حد</option>${others.map(([id]) => `<option value="${h(id)}">${h(nm(id))} · ${h(roleLbl(id))}</option>`).join('')}</select>` : ''}</div>`);
  renderChatBadge();
}
function renderChat() {
  const el = $('#chatList'), rid = CH.rid; if (!el || !rid) return;
  $('#chatF').hidden = !canChat(rid) || !S.canWrite;
  if (!canChat(rid)) { el.innerHTML = '<p class="note">إنت مش من المشاركين في محادثة الطلب ده. أي حد من المشاركين يقدر يضيفك.</p>'; return; }
  if (S.isOwner && !inChat(rid)) el.dataset.watch = '1'; else delete el.dataset.watch;
  const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
  el.innerHTML = CH.msgs.length ? CH.msgs.map((m, i) => {
    const prev = CH.msgs[i - 1], same = prev && prev.by === m.by && m.at - prev.at < 5 * 6e4;
    return `<div class="cm${m.by === S.uid ? ' me' : ''}${same ? ' same' : ''}">${same ? '<i class="av sp"></i>' : `<i class="av">${h(ini(m.by))}</i>`}<div class="bd">${same ? '' : `<small>${h(nm(m.by))} · ${h(roleLbl(m.by))} · ${ago(m.at)}</small>`}<p>${h(m.text)}</p></div></div>`;
  }).join('') : '<p class="note">ابدأ المحادثة مع الفريق على الطلب ده.</p>';
  if (atBottom || CH.msgs.at(-1)?.by === S.uid) el.scrollTop = el.scrollHeight;
}
async function sendChat() {
  const rid = S.open, r = S.req[rid], ta = $('#chatT'), text = ta.value.trim();
  if (!text || !r || !canChat(rid)) return;
  ta.value = ''; const now = Date.now();
  const ok = await enq('chat:' + rid, () => store().collection('chats/' + rid + '/msgs').doc().set({ by: S.uid, at: now, text: text.slice(0, 4000) }).then(() => true));
  if (!ok) { ta.value = text; return; }
  const c = S.chats[rid] || {};
  const mem = [...new Set([...(c.members || []), S.uid, r.assignee, r.createdBy].filter(staffId))];
  await sSet('chats/' + rid, { ...c, members: mem, lastAt: now, lastBy: S.uid, lastText: text.slice(0, 140), code: r.code || '', title: r.title || '', clientId: r.clientId || '' });
  markRead(rid, now);
}
document.addEventListener('submit', e => { if (e.target.id === 'chatF') { e.preventDefault(); sendChat(); } });
document.addEventListener('keydown', e => { if (e.target.id === 'chatT' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendChat(); } });
document.addEventListener('click', e => {
  const tb = e.target.closest('[data-dtab]');
  if (tb) { S.dTab = tb.dataset.dtab; applyTab(); if (S.dTab === 'team') { renderChat(); const l = $('#chatList'); l.scrollTop = l.scrollHeight; if (CH.msgs.length && inChat(S.open)) markRead(S.open, CH.msgs.at(-1).at); } return; }
  if (e.target.closest('#chatBtn')) { e.stopPropagation(); chatInbox(); return; }
  const all2 = e.target.closest('[data-chatall]'); if (all2) { e.stopPropagation(); S.chatAll = all2.dataset.chatall === '1'; chatInbox(true); return; }
  const go = e.target.closest('[data-chatopen]'); if (go) { $('.pop')?.remove(); openReq(go.dataset.chatopen, 'team'); }
});
document.addEventListener('change', async e => {
  if (e.target.id !== 'chatAdd' || !e.target.value) return;
  const rid = S.open, id = e.target.value, c = S.chats[rid] || {}, r = S.req[rid];
  e.target.blur();
  await sSet('chats/' + rid, { lastAt: 0, lastBy: '', lastText: '', code: r.code || '', title: r.title || '', clientId: r.clientId || '', ...c, members: [...new Set([...chatMembers(rid), id])] });
  toast(`اتضاف ${nm(id)} للمحادثة`, 'ok');
});
function chatInbox(keep) {
  const old = $('.pop'); if (old && !keep) { old.remove(); return; } old?.remove();
  const ids = Object.keys(S.chats || {}).filter(rid => (S.chatAll && S.isOwner) || inChat(rid)).sort((a, b) => (S.chats[b].lastAt || 0) - (S.chats[a].lastAt || 0));
  const p = document.createElement('div'); p.className = 'pop inbox';
  const b = $('#chatBtn').getBoundingClientRect();
  p.style.top = (b.bottom + 8) + 'px'; p.style.left = Math.max(12, b.left - 320) + 'px';
  p.innerHTML = `<h4>الرسايل</h4>${S.isOwner ? `<div class="seg" style="padding:0 8px 8px"><label><input type="radio" name="ibx" data-chatall="0" ${S.chatAll ? '' : 'checked'}>محادثاتي</label><label><input type="radio" name="ibx" data-chatall="1" ${S.chatAll ? 'checked' : ''}>كل المحادثات (متابعة)</label></div>` : ''}
   ${ids.length ? ids.slice(0, 40).map(rid => { const c = S.chats[rid], u = unreadChat(rid); return `<button data-chatopen="${h(rid)}" class="${u ? 'unr' : ''}"><i class="av">${h(ini(c.lastBy))}</i><span style="flex:1;min-width:0"><b>${h(c.code || '')} · ${h(c.title || S.req[rid]?.title || '')}</b><br><small class="note">${h(S.clients[c.clientId]?.name || '')}${c.lastBy ? ' · ' + h(nm(c.lastBy)) + ': ' : ''}${h((c.lastText || '').slice(0, 60))}</small></span><small class="note">${c.lastAt ? ago(c.lastAt) : ''}</small>${u ? '<span class="n">جديد</span>' : ''}</button>`; }).join('')
     : '<p class="empty">مفيش محادثات لسه. افتح أي طلب واكتب في «شات الفريق».</p>'}`;
  document.body.append(p);
}
/* ============ نوافذ ============ */
function modal(title, body, foot, init) {
  const ov = $('#ov');
  ov.innerHTML = `<div class="ov center" id="mOv"><div class="mpanel" role="dialog" aria-modal="true" aria-label="${h(title)}"><div class="mhead"><h2>${h(title)}</h2><button class="x" data-close aria-label="قفل">×</button></div><div class="mbody">${body}</div><div class="mfoot">${foot.join('')}</div></div></div>`;
  const m = $('.mpanel', ov);
  init && init(m);
  setTimeout(() => $('input:not([type=radio]):not([type=hidden]),textarea', m)?.focus(), 50);
  return m;
}
function closeModal() { $('#ov').innerHTML = ''; }
function ask(msg, okT = 'تمام') {
  return new Promise(res => {
    const wrap = document.createElement('div');
    wrap.className = 'ov center'; wrap.style.zIndex = 80;
    wrap.innerHTML = `<div class="mpanel" style="width:min(440px,100%)"><div class="mbody"><p style="margin:0;font-size:17px">${h(msg)}</p></div><div class="mfoot"><button class="btn" data-a="0">لأ</button><button class="btn p" data-a="1">${h(okT)}</button></div></div>`;
    document.body.append(wrap);
    wrap.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b || e.target === wrap) { wrap.remove(); res(b?.dataset.a === '1'); } });
    $('[data-a="1"]', wrap).focus();
  });
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-close]') || e.target.id === 'mOv') closeModal();
  if (e.target.id === 'dOv' || e.target.closest('[data-dclose]')) closeDrawer();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if ($('.ov.center[style]')) return; if ($('#mOv')) closeModal(); else if (S.open) closeDrawer(); $('.pop')?.remove(); }
  if (e.key === 'Enter' && e.target.matches?.('[data-open]') && e.target.tagName !== 'BUTTON') openReq(e.target.dataset.open);
  if ((e.key === 'n' || e.key === 'ن') && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) && !$('#mOv') && role() && S.canWrite) { e.preventDefault(); reqForm(); }
});

/* ============ فورم الطلب ============ */
function fieldHtml(f, v) {
  const id = 'tf_' + f.k, val = h(v ?? '');
  if (f.t === 'select') return `<div class="f"><label for="${id}">${f.l}</label><select class="sel" id="${id}" data-tf="${f.k}"><option value="">—</option>${f.o.map(o => `<option ${v === o ? 'selected' : ''}>${h(o)}</option>`).join('')}</select></div>`;
  if (f.t === 'textarea') return `<div class="f" style="grid-column:1/-1"><label for="${id}">${f.l}</label><textarea class="inp" id="${id}" data-tf="${f.k}" style="min-height:70px">${val}</textarea></div>`;
  return `<div class="f"><label for="${id}">${f.l}</label><input class="inp" id="${id}" data-tf="${f.k}" type="${f.t || 'text'}" value="${val}" placeholder="${h(f.ph || '')}"></div>`;
}
function reqForm(editId) {
  const r = editId ? S.req[editId] : null;
  const cl = role() === 'client';
  const cs = Object.entries(S.clients).filter(([, c]) => c.active !== false);
  const type0 = r?.type || 'design', client0 = r?.clientId || (cl ? myClient() : S.f.client || '');
  const body = `
   ${cl ? '' : `<div class="f"><label for="rClient">العميل</label><select class="sel" id="rClient"><option value="">اختار العميل</option>${cs.map(([id, c]) => `<option value="${h(id)}" ${client0 === id ? 'selected' : ''}>${h(c.name)}</option>`).join('')}</select></div>`}
   <div class="f"><span>نوع الشغل</span><div class="types">${Object.entries(TYPES).map(([k, t]) => `<label style="--tc:${t.c}"><input type="radio" name="rType" value="${k}" ${k === type0 ? 'checked' : ''}><i>${t.i}</i>${t.n}</label>`).join('')}</div></div>
   <div id="rQuota"></div>
   <div class="f"><label for="rTitle">عنوان الطلب</label><input class="inp" id="rTitle" maxlength="120" value="${h(r?.title || '')}" placeholder="مثلاً: بوست عرض الليزر لشهر يناير"></div>
   <div class="f"><div style="display:flex;align-items:center;gap:8px"><label for="rBrief" style="font-weight:600;font-size:14px;margin-inline-end:auto">البريف: محتاجين إيه بالظبط؟</label>${sample ? '<button type="button" class="ai" id="aiBrief">✦ رتّب البريف بالذكاء الاصطناعي</button>' : ''}</div>
    <textarea class="inp" id="rBrief" style="min-height:130px" placeholder="اكتب بكلامك العادي: الفكرة، الجمهور، الكلام المطلوب، أي حاجة مهمة…">${h(r?.brief || '')}</textarea></div>
   <div class="fg" id="rFields"></div>
   <div class="f"><label for="rLinks">لينكات مرجعية (اختياري)</label><input class="inp" id="rLinks" dir="ltr" value="${h(r?.links || '')}" placeholder="https://… لينك درايف أو ريل مرجعي"></div>
   <div class="fg">
    <div class="f"><label for="rDl">ميعاد التسليم</label><input class="inp" type="date" id="rDl" value="${h(r?.deadline || addDays(sla(type0)))}"><small class="note" id="rDlHint"></small></div>
    <div class="f"><span>الأولوية</span><div class="seg">${Object.entries(PRI).map(([k, p]) => `<label><input type="radio" name="rPri" value="${k}" ${(r?.priority || 'normal') === k ? 'checked' : ''}>${p.n}</label>`).join('')}</div></div>
    ${!cl ? `<div class="f"><label for="rWho">المسؤول</label><select class="sel" id="rWho"><option value="">لسه — يتوزّع بعدين</option>${teamList().map(id => `<option value="${h(id)}" ${r?.assignee === id ? 'selected' : ''}>${h(nm(id))}</option>`).join('')}</select></div>` : ''}
   </div>
   ${!r && assets ? `<div class="f"><span>ملفات مرجعية (صور، لوجو، فيديو، PDF)</span><label class="upl" style="min-height:70px"><input type="file" id="rFiles" multiple accept="image/*,video/*,application/pdf"><span id="rFilesL">دوس هنا أو اسحب الملفات</span></label></div>` : ''}`;
  const m = modal(r ? 'تعديل الطلب ' + r.code : 'طلب شغل جديد', body, [`<button class="btn" data-close>إلغاء</button>`, `<button class="btn p" id="rSave">${r ? 'حفظ التعديلات' : 'ابعت الطلب'}</button>`], m => {
    let dlTouched = !!r;
    const ty = () => $('input[name=rType]:checked', m).value;
    const cid = () => cl ? myClient() : $('#rClient', m).value;
    const drawFields = (vals) => { const t = TYPES[ty()]; put($('#rFields', m), t.f.map(f => fieldHtml(f, vals?.[f.k])).join('')); };
    const drawQuota = () => {
      const c = S.clients[cid()], t = ty(), el = $('#rQuota', m);
      if (!c) { el.innerHTML = ''; return; }
      const p = +(c.pkg || {})[t] || 0, u = usage(cid(), t) - (r && r.type === t && r.clientId === cid() ? 1 : 0);
      el.innerHTML = p ? `<div class="hint ${u >= p ? 'warn' : ''}">${u >= p ? `الباقة الشهرية خلصت لـ«${TYPES[t].s}» (${u} من ${p}). الطلب ده هيتحسب إضافي.` : `باقي في الباقة الشهر ده: <b>${p - u}</b> من ${p} ${TYPES[t].s}.`}</div>`
        : `<div class="hint warn">«${TYPES[t].n}» مش ضمن باقة ${h(c.name)}، فالطلب هيتحسب إضافي.</div>`;
    };
    const dlHint = () => { $('#rDlHint', m).textContent = `المدة المعتادة لـ${TYPES[ty()].s}: ${sla(ty())} يوم`; };
    drawFields(r?.fields); drawQuota(); dlHint();
    $('#rDl', m).addEventListener('input', () => dlTouched = true);
    m.addEventListener('change', e => {
      if (e.target.name === 'rType') { const keep = {}; $$('[data-tf]', m).forEach(i => keep[i.dataset.tf] = i.value); drawFields(keep); drawQuota(); dlHint(); if (!dlTouched) $('#rDl', m).value = addDays(sla(ty())); }
      if (e.target.id === 'rClient') drawQuota();
      if (e.target.id === 'rFiles') $('#rFilesL', m).textContent = [...e.target.files].map(f => f.name).join('، ') || 'دوس هنا أو اسحب الملفات';
    });
    $('#aiBrief', m)?.addEventListener('click', e => aiBrief(e.currentTarget, m, ty, cid, drawFields));
    $('#rSave', m).onclick = async e => {
      const title = $('#rTitle', m).value.trim(), client = cid();
      if (!client) return toast('اختار العميل', 'err');
      if (!title) return toast('اكتب عنوان للطلب', 'err');
      const fields = {}; $$('[data-tf]', m).forEach(i => { if (i.value.trim()) fields[i.dataset.tf] = i.value.trim(); });
      const d = { title, type: ty(), clientId: client, brief: $('#rBrief', m).value.trim(), fields, links: $('#rLinks', m).value.trim(), deadline: $('#rDl', m).value || '', priority: $('input[name=rPri]:checked', m).value };
      if (!cl) d.assignee = $('#rWho', m).value;
      e.target.disabled = true;
      if (r) {
        if (!cl && d.assignee !== r.assignee) d.assignedAt = d.assignee ? Date.now() : null;
        const ok = await api.updReq(editId, { ...d, log: addLog(r, 'عدّل بيانات الطلب') });
        if (ok) { closeModal(); toast('اتحفظ', 'ok'); }
        e.target.disabled = false; return;
      }
      const now = Date.now();
      const doc = { ...d, assignee: d.assignee || '', assignedAt: d.assignee ? now : null, code: nextCode(), stage: 'new', createdBy: S.uid || '', createdAt: now, updatedAt: now, stageAt: now, doneAt: null, revisions: 0, files: [], checklist: m._aiChecklist || [], log: [{ by: S.uid || '', at: now, t: 'اتعمل الطلب' }] };
      const files = [...($('#rFiles', m)?.files || [])];
      const id = await api.addReq(doc);
      e.target.disabled = false;
      if (!id) return;
      closeModal(); toast(`اتسجل الطلب ${doc.code}`, 'ok');
      if (files.length) uploadFiles(id, files, 'ref');
    };
  });
  return m;
}
async function aiBrief(btn, m, ty, cid, drawFields) {
  const raw = $('#rBrief', m).value.trim();
  if (!raw) return toast('اكتب أي كلام عن الطلب الأول، وأنا أرتّبه', 'warn');
  const t = TYPES[ty()], c = S.clients[cid()];
  const prompt = `إنت مسؤول حسابات في وكالة "أستيرا" للتسويق الطبي في مصر.
العميل: ${c?.name || 'غير محدد'} (${c?.specialty || ''}). نوع الشغل المطلوب: ${t.n}.
ملاحظات العميل عن ستايله: ${c?.notes || 'لا يوجد'}
الكلام اللي اتكتب عن الطلب:
"""${raw.slice(0, 3000)}"""
رتّب الكلام ده كبريف واضح لفريق التنفيذ بالعامية المصرية المهذبة، من غير ما تخترع معلومات طبية أو أسعار مش مذكورة.
رجّع JSON بس بالشكل ده:
{"title":"عنوان قصير للطلب","brief":"البريف في سطور، كل نقطة تبدأ بـ - ","checklist":["خطوة تنفيذ قصيرة"],"fields":{${t.f.map(f => `"${f.k}":"${f.l}${f.o ? ' (اختار من: ' + f.o.join(' / ') + ')' : ''}"`).join(',')}},"questions":["سؤال ناقص لازم نسأله للعميل"]}
املا fields باللي مفهوم من الكلام بس وسيب الباقي فاضي "".`;
  btn.disabled = true; const old = btn.textContent; btn.textContent = 'بيرتّب…';
  try {
    const v = await sample.json(prompt, { modelTier: 'default' });
    if (v && typeof v === 'object') {
      if (v.title && !$('#rTitle', m).value.trim()) $('#rTitle', m).value = String(v.title).slice(0, 120);
      let b = String(v.brief || raw);
      if (Array.isArray(v.questions) && v.questions.length) b += '\n\nأسئلة محتاجين نتأكد منها:\n' + v.questions.map(q => '- ' + q).join('\n');
      $('#rBrief', m).value = b;
      if (v.fields && typeof v.fields === 'object') { const cur = {}; $$('[data-tf]', m).forEach(i => cur[i.dataset.tf] = i.value); for (const [k, val] of Object.entries(v.fields)) if (val && !cur[k]) cur[k] = String(val); drawFields(cur); }
      m._aiChecklist = Array.isArray(v.checklist) ? v.checklist.slice(0, 12).map(x => ({ t: String(x).slice(0, 140), d: false })) : null;
      toast('اترتّب البريف، راجعه قبل ما تبعت', 'ok');
    }
  } catch (e) { toast(e?.code === 'rate_limited' ? 'استنى شوية وجرّب تاني' : 'الذكاء الاصطناعي مش متاح دلوقتي', 'err'); }
  btn.disabled = false; btn.textContent = old;
}

/* ============ رفع الملفات ============ */
async function uploadFiles(id, files, kind) {
  if (!assets) return toast('رفع الملفات مش متاح لحسابك', 'err');
  const added = [];
  for (const f of files) {
    if (f.size > 32 * 1048576) { toast(`«${f.name}» أكبر من 32 ميجا`, 'err'); continue; }
    toast(`بيترفع ${f.name}…`);
    try {
      const a = await assets.upload(f);
      added.push({ id: a.id, url: a.url || '', name: f.name.slice(0, 120), type: f.type || a.contentType || '', size: a.sizeBytes || f.size, by: S.uid || '', at: Date.now(), kind });
    } catch (e) { toast(e?.code === 'unsupported_type' ? e.message : `ما اترفعش «${f.name}»`, 'err'); }
  }
  if (!added.length) return;
  if (!S.req[id]) await new Promise(res => setTimeout(res, 2000));
  const r = S.req[id]; if (!r) return toast('الطلب مش موجود', 'err');
  await api.updReq(id, { files: [...(r.files || []), ...added], log: addLog(r, kind === 'delivery' ? `رفع ${added.length} ملف تسليم` : `أضاف ${added.length} ملف مرجعي`) });
  toast('اترفعت الملفات', 'ok');
}

/* ============ تفاصيل الطلب ============ */
let unsubC = null, comments = [];
function openReq(id, tab) {
  if (!S.req[id]) return;
  $('.pop')?.remove();
  S.open = id; comments = [];
  let d = $('#drawer');
  if (!d) {
    d = document.createElement('div'); d.id = 'drawer';
    d.innerHTML = `<div class="ov" id="dOv"><div class="dpanel" role="dialog" aria-modal="true" aria-label="تفاصيل الطلب"><div id="dH" data-put></div><div id="dB" data-put></div>
     <div class="dsec"><div class="dtabs" id="dTabs" role="tablist"><button role="tab" data-dtab="team">شات الفريق <em id="dTabN" hidden></em></button><button role="tab" data-dtab="client">المناقشة مع العميل</button></div>
      <div id="paneTeam"><div id="chatHd" data-put></div><div class="cmts chat" id="chatList"></div>
       <form class="cform" id="chatF"><textarea class="inp" id="chatT" style="min-height:60px" placeholder="اكتب رسالة للفريق… (Enter للإرسال، Shift+Enter لسطر جديد)"></textarea><div class="r"><span class="note">المحادثة دي للمشاركين في الطلب، ومالك الشركة يقدر يطّلع عليها.</span><button class="btn p" type="submit">ابعت</button></div></form></div>
      <div id="paneClient"><div class="cmts" id="cList"><p class="note">بيحمّل…</p></div>
      <form class="cform" id="cForm"><textarea class="inp" id="cText" style="min-height:70px" placeholder="اكتب تعليق أو سؤال…"></textarea><div class="r"><label class="chk" id="cIntW"><input type="checkbox" id="cInt"> ملاحظة داخلية (العميل مش هيشوفها)</label><button class="btn p" type="submit">ابعت</button></div></form></div></div>
     <div id="dL" data-put></div></div></div>`;
    document.body.append(d);
  }
  d.hidden = false;
  $('#cIntW').hidden = !isTeam(); $('#cForm').hidden = !S.canWrite;
  S.dTab = isTeam() ? (tab || 'team') : 'client';
  renderDrawer();
  unsubC?.(); unsubC = api.listenComments(id, list => { comments = list; renderComments(); });
  openChat(id);
  setTimeout(() => { $('#dH .x')?.focus(); if (tab) $('#dTabs')?.scrollIntoView({ block: 'start' }); }, 60);
}
function closeDrawer() { S.open = null; unsubC?.(); unsubC = null; CH.unsub?.(); CH.unsub = null; CH.rid = ''; const d = $('#drawer'); if (d) d.hidden = true; }
function renderComments() {
  const el = $('#cList'); if (!el) return;
  if (comments === null) { el.innerHTML = '<p class="note">مش قادر أحمّل التعليقات دلوقتي.</p>'; return; }
  const list = comments.filter(c => isTeam() || !c.internal);
  el.innerHTML = list.length ? list.map(c => `<div class="cm${c.internal ? ' int' : ''}"><i class="av">${h(ini(c.by))}</i><div class="bd"><small>${h(nm(c.by))}${S.members[c.by]?.kind === 'client' ? ' · العميل' : ''} · ${ago(c.at)}${c.internal ? ' · داخلي' : ''}</small><p>${h(c.text)}</p></div></div>`).join('') : '<p class="note">لسه مفيش تعليقات.</p>';
}
document.addEventListener('submit', async e => {
  if (e.target.id !== 'cForm') return;
  e.preventDefault();
  const t = $('#cText').value.trim(); if (!t || !S.open) return;
  const internal = isTeam() && $('#cInt').checked;
  $('#cText').value = '';
  await api.addComment(S.open, { by: S.uid || '', at: Date.now(), text: t.slice(0, 4000), internal });
});
function renderDrawer() {
  const r = S.req[S.open];
  if (!r) { closeDrawer(); return; }
  const t = TYPES[r.type] || TYPES.design, c = S.clients[r.clientId], team = isTeam(), w = S.canWrite, cl = role() === 'client';
  const si = SN[r.stage]?.i ?? 0;
  put($('#dH'), `<div class="dh2"><div class="ttl"><div style="flex:1"><div class="ct" style="margin-bottom:6px"><span class="type" style="--tc:${t.c}">${t.i} ${t.n}</span><span class="pill" dir="ltr">${h(r.code)}</span>${r.sample ? '<span class="pill">تجريبي</span>' : ''}</div><h2>${h(r.title)}</h2></div>
    ${w && (team || (cl && r.stage === 'new')) ? '<button class="btn s" id="dEdit">تعديل</button>' : ''}<button class="x" data-dclose aria-label="قفل">×</button></div>
   <div class="stg">${STAGES.map((s, i) => `<button style="--sc:${s.c}" class="${i < si ? 'past' : i === si ? 'cur' : ''}" ${team && w ? `data-stage="${s.id}"` : 'disabled'}>${i < si ? '✓ ' : ''}${s.n}</button>`).join('')}</div></div>`);
  const fields = (t.f || []).filter(f => r.fields?.[f.k]);
  const files = r.files || [];
  const fileTile = f => {
    const u = fileUrl(f), img = /^image\//.test(f.type), vid = /^video\//.test(f.type);
    const can = w && (team || f.by === S.uid);
    return `<div class="file"><a href="${u}" target="_blank" rel="noopener">${img ? `<img src="${u}" alt="${h(f.name)}" loading="lazy">` : vid ? `<video src="${u}" muted preload="metadata"></video>` : `<span class="ph">${h((f.name.split('.').pop() || 'ملف').toUpperCase().slice(0, 5))}</span>`}<span title="${h(f.name)}">${h(f.name)}</span></a>${can ? `<button class="del" data-delfile="${h(f.id)}" aria-label="مسح">×</button>` : ''}</div>`;
  };
  const upl = kind => assets && w && (team || kind === 'ref') ? `<label class="upl"><input type="file" multiple data-upl="${kind}">+ ارفع ${kind === 'delivery' ? 'تسليم' : 'ملف'}</label>` : '';
  const refs = files.filter(f => f.kind !== 'delivery'), dels = files.filter(f => f.kind === 'delivery');
  const wa = String(c?.phone || '').replace(/\D/g, '');
  const waMsg = `أهلاً ${c?.name || ''}، معاكم فريق أستيرا. طلبكم ${r.code} «${r.title}» حالته دلوقتي: ${SN[r.stage]?.n}.` + (r.stage === 'client' ? ' التسليم جاهز ومستني مراجعتكم وموافقتكم على بوابة أستيرا.' : '');
  const revOver = (r.revisions || 0) >= freeRev();
  put($('#dB'), `
   ${r.stage === 'client' && (cl || role() === 'manager') && w ? `<div class="dsec"><div class="cbox"><b>التسليم جاهز ومستني ${cl ? 'موافقتك' : 'موافقة العميل'}</b><span class="note">راجع ملفات التسليم تحت. لو تمام دوس «موافق»، ولو محتاج تعديل اكتب المطلوب.</span>
     ${revOver ? `<span class="hint warn">استخدمت ${r.revisions} من ${freeRev()} جولات تعديل مجانية. أي تعديل زيادة ممكن يتحسب إضافي.</span>` : ''}
     <textarea class="inp" id="revTxt" placeholder="لو فيه تعديل، اكتبه هنا بالتفصيل…" style="min-height:70px"></textarea>
     <div class="act"><button class="btn g" id="approve">موافق، اعتمد التسليم</button><button class="btn r" id="askRev">محتاج تعديل</button></div></div></div>` : ''}
   <div class="dsec"><div class="meta2">
    <div><small>العميل</small><b><i class="dot" style="background:${OK_COLOR(c?.color)}"></i> ${h(c?.name || '—')}</b></div>
    <div><small>المسؤول</small>${team && w ? `<select class="sel" id="dWho"><option value="">غير مُسند</option>${teamList().map(id => `<option value="${h(id)}" ${r.assignee === id ? 'selected' : ''}>${h(nm(id))}</option>`).join('')}</select>` : `<b>${h(nm(r.assignee))}</b>`}</div>
    <div><small>ميعاد التسليم</small>${team && w ? `<input class="inp" type="date" id="dDl" value="${h(r.deadline || '')}">` : `<b>${fmtD(r.deadline)}</b>`}${r.stage !== 'done' && r.deadline ? dlBadge(r) : ''}</div>
    <div><small>الأولوية</small>${team && w ? `<select class="sel" id="dPri">${Object.entries(PRI).map(([k, p]) => `<option value="${k}" ${r.priority === k ? 'selected' : ''}>${p.n}</option>`).join('')}</select>` : `<b>${PRI[r.priority]?.n || ''}</b>`}</div>
    <div><small>جولات التعديل</small><b class="${revOver ? 'rev' : ''}">${r.revisions || 0} من ${freeRev()}</b></div>
    <div><small>اتطلب</small><b>${fmtMs(r.createdAt)}</b><small>${ago(r.createdAt)}${r.createdBy ? ' · ' + h(nm(r.createdBy)) : ''}</small></div>
    <div><small>استلمها المسؤول</small><b>${r.assignee && r.assignedAt ? fmtMs(r.assignedAt) : '—'}</b></div>
   </div>
   <div class="act">${team && wa ? `<a class="btn s" href="https://wa.me/${wa}?text=${encodeURIComponent(waMsg)}" target="_blank" rel="noopener">بلّغ العميل على واتساب</a>` : ''}${team && w && !r.assignee ? '<button class="btn s p" data-grab="' + h(r.id) + '">استلمها أنا</button>' : ''}${team && w && r.stage !== 'done' && r.stage !== 'client' ? '<button class="btn s" id="toClient">ابعت للعميل يراجع</button>' : ''}</div></div>
   <div class="dsec"><h3>البريف</h3>${r.brief ? `<div class="brief">${h(r.brief)}</div>` : '<p class="note">مفيش بريف مكتوب.</p>'}
    ${fields.length ? `<dl class="kv">${fields.map(f => `<dt>${f.l}</dt><dd>${h(r.fields[f.k])}</dd>`).join('')}</dl>` : ''}
    ${r.links ? `<div class="note">لينكات: ${r.links.split(/\s+/).map(u => safeUrl(u) ? `<a href="${h(u)}" target="_blank" rel="noopener" dir="ltr">${h(u.slice(0, 60))}</a>` : h(u)).join(' ')}</div>` : ''}
    ${c?.notes && team ? `<div class="hint"><b>ملاحظات العميل:</b> ${h(c.notes)}</div>` : ''}</div>
   ${team ? `<div class="dsec"><h3>خطوات التنفيذ <span class="note">${(r.checklist || []).filter(x => x.d).length}/${(r.checklist || []).length}</span></h3><div class="cl2">${(r.checklist || []).map((x, i) => `<label class="${x.d ? 'done' : ''}"><input type="checkbox" data-ck="${i}" ${x.d ? 'checked' : ''} ${w ? '' : 'disabled'}><span style="flex:1">${h(x.t)}</span>${w ? `<button class="btn s r" type="button" data-ckdel="${i}" aria-label="مسح">×</button>` : ''}</label>`).join('')}</div>
     ${w ? '<form id="ckF" style="display:flex;gap:8px"><input class="inp" id="ckT" style="flex:1" placeholder="ضيف خطوة…"><button class="btn">ضيف</button></form>' : ''}</div>` : ''}
   <div class="dsec"><h3>ملفات التسليم <span class="note">${dels.length}</span></h3><div class="files">${dels.map(fileTile).join('')}${upl('delivery')}</div>${!dels.length && !team ? '<p class="note">لسه مفيش تسليمات.</p>' : ''}</div>
   <div class="dsec"><h3>ملفات مرجعية <span class="note">${refs.length}</span></h3><div class="files">${refs.map(fileTile).join('')}${upl('ref')}</div>${!assets ? '<p class="note">رفع الملفات متاح للأعضاء اللي ليهم صلاحية Contributor أو أعلى.</p>' : ''}</div>
   ${team && sample ? `<div class="dsec"><h3>مساعد الأفكار<button class="ai" id="aiIdeas">✦ اقترح أفكار وكابشن</button></h3><div id="aiOut" class="aiout" hidden></div><div class="act" id="aiAct" hidden><button class="btn s" id="aiCopy">انسخ</button><button class="btn s" id="aiNote">احفظه كملاحظة داخلية</button></div></div>` : ''}`);
  put($('#dL'), `<div class="dsec"><h3>سجل الحركة</h3><div class="log">${(r.log || []).slice().reverse().slice(0, 15).map(l => `<div>${h(l.t)} · ${l.by ? h(nm(l.by)) + ' · ' : ''}${ago(l.at)}</div>`).join('')}</div>
   ${role() === 'manager' && w ? '<button class="btn r s" id="dDel" style="justify-self:start">مسح الطلب</button>' : ''}</div>`);
  renderComments();
}
/* أحداث الدرج */
document.addEventListener('click', async e => {
  const t = e.target;
  const op = t.closest('[data-open]');
  if (op && !t.closest('[data-grab]') && !t.closest('#drawer') ) { openReq(op.dataset.open); return; }
  if (op && t.closest('.pop')) { openReq(op.dataset.open); return; }
  const g = t.closest('[data-grab]');
  if (g) { e.stopPropagation(); const r = S.req[g.dataset.grab]; if (!r) return; const p = { assignee: S.uid, assignedAt: Date.now(), log: addLog(r, 'استلم الطلب') }; if (r.stage === 'new') { p.stage = 'brief'; p.stageAt = Date.now(); } api.updReq(r.id, p); toast('الطلب بقى عندك', 'ok'); return; }
  if (t.closest('[data-new]') || t.id === 'newBtn') { reqForm(); return; }
  if (t.closest('[data-client]')) { clientForm(t.closest('[data-client]').dataset.client); return; }
  if (t.id === 'csv') { exportCsv(); return; }
  const r = S.req[S.open];
  if (t.closest('[data-stage]') && r) { moveStage(r.id, t.closest('[data-stage]').dataset.stage); return; }
  if (t.id === 'dEdit' && r) { reqForm(r.id); return; }
  if (t.id === 'toClient' && r) { if (!(r.files || []).some(f => f.kind === 'delivery') && !await ask('مفيش ملفات تسليم مرفوعة. تبعت للعميل برضه؟', 'ابعت')) return; moveStage(r.id, 'client', 'بعت التسليم للعميل يراجعه'); return; }
  if (t.id === 'approve' && r) { moveStage(r.id, 'done', 'العميل وافق على التسليم ✓'); const txt = $('#revTxt')?.value.trim(); if (txt) api.addComment(r.id, { by: S.uid || '', at: Date.now(), text: txt, internal: false }); return; }
  if (t.id === 'askRev' && r) {
    const txt = $('#revTxt').value.trim(); if (!txt) { toast('اكتب التعديل المطلوب الأول', 'warn'); $('#revTxt').focus(); return; }
    await api.addComment(r.id, { by: S.uid || '', at: Date.now(), text: 'طلب تعديل: ' + txt, internal: false });
    moveStage(r.id, 'revision', 'طلب تعديل: ' + txt.slice(0, 80)); return;
  }
  if (t.closest('[data-delfile]') && r) {
    e.preventDefault(); const fid = t.closest('[data-delfile]').dataset.delfile; const f = (r.files || []).find(x => x.id === fid);
    if (!f || !await ask(`تمسح «${f.name}»؟`, 'امسح')) return;
    await api.updReq(r.id, { files: r.files.filter(x => x.id !== fid), log: addLog(r, 'مسح ملف ' + f.name) });
    if (assets && !S.demo) assets.delete(fid).catch(() => {});
    return;
  }
  if (t.closest('[data-ckdel]') && r) { e.preventDefault(); const i = +t.closest('[data-ckdel]').dataset.ckdel; api.updReq(r.id, { checklist: r.checklist.filter((_, j) => j !== i) }); return; }
  if (t.id === 'dDel' && r) { if (await ask(`تمسح الطلب ${r.code} نهائي؟ مش هينفع يرجع.`, 'امسح نهائي')) { closeDrawer(); api.delReq(r.id); } return; }
  if (t.id === 'aiIdeas' && r) { aiIdeas(r, t); return; }
  if (t.id === 'aiCopy') { navigator.clipboard.writeText($('#aiOut').textContent).then(() => toast('اتنسخ'), () => toast('النسخ مش متاح', 'err')); return; }
  if (t.id === 'aiNote' && r) { api.addComment(r.id, { by: S.uid || '', at: Date.now(), text: $('#aiOut').textContent.slice(0, 4000), internal: true }); toast('اتحفظت كملاحظة داخلية', 'ok'); return; }
  if (t.id === 'approveAll') return;
  const ap = t.closest('[data-approve]');
  if (ap) { const id = ap.dataset.approve, m = S.members[id]; if (m.kind === 'client' && !m.clientId) return toast('اختار العميل اللي الحساب ده تبعه الأول', 'warn'); api.saveMember(id, { ...m, kind: m.ask === 'sales' && m.kind === 'team' ? 'sales' : m.kind, status: 'active' }); toast(m.ask === 'sales' ? 'اتضاف للسيلز' : 'اتضاف للفريق', 'ok'); return; }
  const rm = t.closest('[data-rm]');
  if (rm) { if (await ask('تشيل العضو ده من السيستم؟ (علشان تمنعه نهائي شيله كمان من Share)', 'شيله')) api.delMember(rm.dataset.rm); return; }
  if (t.id === 'sSave') {
    const s = { ...S.settings, freeRev: Math.max(0, +$('#sRev').value || 0), sla: {} };
    $$('[data-sla]').forEach(i => s.sla[i.dataset.sla] = Math.max(1, +i.value || 1));
    if (await api.saveSettings(s)) toast('اتحفظت الإعدادات', 'ok'); return;
  }
  if (t.id === 'clearSample') {
    if (!await ask('تمسح كل الطلبات والعملاء التجريبيين؟', 'امسحهم')) return;
    for (const r2 of all().filter(x => x.sample)) await api.delReq(r2.id);
    for (const [id, c] of Object.entries(S.clients)) if (c.sample) await api.delClient(id);
    toast('اتمسحت البيانات التجريبية', 'ok');
  }
});
document.addEventListener('change', e => {
  const r = S.req[S.open]; if (!r || !e.target.closest('#drawer')) return;
  const t = e.target;
  if (t.id === 'dWho') api.updReq(r.id, { assignee: t.value, assignedAt: t.value ? Date.now() : null, log: addLog(r, t.value ? 'أسند الطلب لـ ' + nm(t.value) : 'شال المسؤول') });
  if (t.id === 'dDl') api.updReq(r.id, { deadline: t.value, log: addLog(r, 'غيّر ميعاد التسليم لـ ' + fmtD(t.value)) });
  if (t.id === 'dPri') api.updReq(r.id, { priority: t.value, log: addLog(r, 'غيّر الأولوية لـ ' + PRI[t.value].n) });
  if (t.dataset.ck != null) { const cl = r.checklist.map((x, i) => i === +t.dataset.ck ? { ...x, d: t.checked } : x); api.updReq(r.id, { checklist: cl }); }
  if (t.dataset.upl) { uploadFiles(r.id, [...t.files], t.dataset.upl); t.value = ''; }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'ckF') return; e.preventDefault();
  const r = S.req[S.open], v = $('#ckT').value.trim(); if (!r || !v) return;
  $('#ckT').value = ''; api.updReq(r.id, { checklist: [...(r.checklist || []), { t: v.slice(0, 140), d: false }] });
});
async function aiIdeas(r, btn) {
  const out = $('#aiOut'), c = S.clients[r.clientId];
  out.hidden = false; out.textContent = 'بيفكر…'; btn.disabled = true;
  const prompt = `إنت كريتيف في وكالة "أستيرا" للتسويق الطبي في مصر. اكتب بالعامية المصرية المهذبة.
العميل: ${c?.name || ''} (${c?.specialty || ''}). ستايل العميل: ${c?.notes || '—'}
نوع الشغل: ${TYPES[r.type]?.n}. العنوان: ${r.title}
البريف: ${(r.brief || '').slice(0, 2500)}
تفاصيل: ${JSON.stringify(r.fields || {})}
اقترح:
1) 3 أفكار تنفيذ مختلفة (سطرين لكل فكرة).
2) لو تصميم أو ريل: hook قوي لأول 3 ثواني أو عنوان رئيسي.
3) كابشن جاهز للنشر بهاشتاجات مناسبة.
متكتبش أي ادعاءات طبية مبالغ فيها أو وعود بنتايج مضمونة.`;
  try {
    await sample(prompt, { modelTier: 'default', onText: ({ text }) => { out.textContent = text; } });
    $('#aiAct').hidden = false;
  } catch (e) { out.textContent = e?.code === 'rate_limited' ? 'استنى شوية وجرّب تاني.' : 'المساعد مش متاح دلوقتي.'; }
  btn.disabled = false;
}

/* ============ التشغيل ============ */
function startDemo() {
  S.demo = true; S.uid = 'me'; S.isMgr = true;
  const d = window.ASTERRA_DEMO(Date.now());
  S.clients = d.clients;
  S.req = Object.fromEntries(Object.entries(d.requests).map(([id, r]) => [id, { id, ...r }]));
  S.isOwner = true;
  S.members = { me: { kind: 'manager', status: 'active', owner: true, title: 'المالك' }, t4: { kind: 'manager', status: 'active', title: 'أكاونت مانجر' }, t1: { kind: 'team', status: 'active', title: 'ديزاينر' }, t2: { kind: 'team', status: 'active', title: 'مونتير' }, t3: { kind: 'team', status: 'active', title: 'كونتنت كريتور' }, p1: { kind: 'client', status: 'pending', clientHint: 'مركز سمايل', at: Date.now() - 36e5 } };
  S.names = { me: 'إنت', t4: 'ياسمين', t1: 'سارة', t2: 'كريم', t3: 'منى', p1: 'حساب عميل جديد' };
  S.demoC = { r1003: [{ id: 'x', by: 't1', at: Date.now() - 5e6, text: 'رفعت 4 سلايدز، مستنيين رأيكم.', internal: false }] };
  {
    const nx = new Date(); nx.setMonth(nx.getMonth() + 1);
    const mo = nx.getFullYear() + '-' + pad(nx.getMonth() + 1);
    memDb.doc('plans/pdemo').set({ clientId: 'c_hala', month: mo, template: 'cosmic', createdAt: Date.now(), updatedAt: Date.now(), by: 'me' });
    [['reel', 3, '3 غلطات بتعمليها في روتين البشرة بالليل', 'ready', [['hook', 'بتغسلي وشك بمية سخنة؟ استني!'], ['scenes', 'مشهد 1: الدكتورة قدام المراية\nمشهد 2: الغلطة الأولى بالنص على الشاشة\nمشهد 3: الحل الصح'], ['cta', 'احجزي استشارتك على واتساب']], 'روتينك الليلي ممكن يكون هو السبب في جفاف بشرتك! الدكتورة هالة بتقولك على 3 غلطات منتشرة وإزاي تتجنبيها.', '#عناية_بالبشرة #جلدية #روتين_ليلي'],
     ['post', 6, 'الفرق بين الإكزيما والصدفية', 'writing', [['onscreen', 'إكزيما ولا صدفية؟ اعرفي الفرق'], ['cta', 'احجز كشف']], '', '#جلدية'],
     ['carousel', 10, 'عرض جلسات الليزر', 'idea', [['onscreen', 'خصم 30% على باكدج الليزر'], ['offer', 'العرض لحد آخر الشهر · 6 جلسات'], ['cta', 'احجزي مكانك']], '', ''],
     ['story', 14, 'سؤال وجواب مع الدكتورة', 'idea', [['onscreen', 'اسأل الدكتورة أي سؤال عن بشرتك']], '', ''],
     ['reel', 18, 'يوم في العيادة', 'approved', [['hook', 'تعالوا نوريكم بيحصل إيه جوه العيادة'], ['scenes', 'استقبال · غرفة الكشف · جهاز الليزر · الفريق'], ['cta', 'احجز على واتساب']], 'جولة سريعة جوه عيادتنا 💙', '#عيادة_د_هالة']
    ].forEach(([f, d, t, st, bl, cap, tags], k) => memDb.doc('plans/pdemo/items/d' + k).set({ date: mo + '-' + pad(d), platform: PLATFORMS[0], format: f, title: t, blocks: bl.map(([kk, tt]) => ({ k: kk, t: tt })), caption: cap, tags, refs: [], status: st, at: k, by: 'me' }));
  }
  S.ready = true; route(true); subscribeChat();
  window.__asterraDemo = { memDb, S };
  memDb.doc('chats/r1002').set({ members: ['me', 't2', 't4'], lastAt: Date.now() - 4e5, lastBy: 't2', lastText: 'خلصت أول نسخة من المونتاج، محتاج رأيكم قبل ما أبعتها للمراجعة', code: 'AST-1002', title: 'ريل: يوم في العيادة', clientId: 'c_hala' });
  [['t4', 'كريم، العميلة عايزة الريل يبدأ بلقطة الاستقبال', 9e5], ['t2', 'تمام، هغيّر الترتيب', 8e5], ['t2', 'خلصت أول نسخة من المونتاج، محتاج رأيكم قبل ما أبعتها للمراجعة', 4e5]].forEach(([by, text, ago2], k) => memDb.doc('chats/r1002/msgs/m' + k).set({ by, text, at: Date.now() - ago2 }));
}
async function refreshNames() {
  if (!user?.profiles) return;
  const ids = new Set(Object.keys(S.members));
  all().forEach(r => { r.assignee && ids.add(r.assignee); r.createdBy && ids.add(r.createdBy); });
  const need = [...ids].filter(id => id && !(id in S.names));
  if (!need.length) return;
  need.forEach(id => S.names[id] = '');
  try { const ps = await user.profiles(need); for (const id of need) S.names[id] = ps?.[id]?.name || ''; renderAll(); } catch {}
}
/* ============ استوديو المحتوى ============ */
const FORMATS = { post: { n: 'بوست', r: '4 / 5' }, carousel: { n: 'كاروسيل', r: '4 / 5' }, reel: { n: 'ريل', r: '9 / 16' }, story: { n: 'ستوري', r: '9 / 16' }, occasion: { n: 'مناسبة / عرض', r: '1 / 1' } };
const PLATFORMS = ['انستجرام + فيسبوك', 'انستجرام', 'فيسبوك', 'تيك توك', 'لينكدإن', 'يوتيوب'];
const PSTATUS = { idea: { n: 'فكرة', c: '#7c8db5' }, writing: { n: 'بيتكتب', c: '#8b5cf6' }, ready: { n: 'جاهز', c: '#1f3fe0' }, approved: { n: 'العميل وافق', c: '#12a150' } };
const BLOCKS = {
  hook: { n: 'Hook · أول 3 ثواني', ph: 'الجملة اللي تشد من أول لحظة' },
  onscreen: { n: 'النص على التصميم', ph: 'العنوان والكلام اللي هيظهر على البوست' },
  scenes: { n: 'المشاهد / السكريبت', ph: 'مشهد 1: …\nمشهد 2: …' },
  cta: { n: 'CTA', ph: 'مثلاً: احجز على واتساب' },
  offer: { n: 'العرض / السعر', ph: 'تفاصيل العرض ومدته' },
  note: { n: 'ملاحظة للمصمم', ph: 'ألوان، ستايل، حاجة ممنوعة…' }
};
const TPLS = { cosmic: 'كوني', clean: 'نظيف', bold: 'جريء' };
const QUICK = { post: ['onscreen', 'cta'], carousel: ['onscreen', 'cta'], reel: ['hook', 'scenes', 'cta'], story: ['onscreen'], occasion: ['onscreen', 'offer', 'cta'] };
const ST = { plans: {}, pid: '', items: {}, sel: '', unsubP: null, unsubI: null, saveT: {}, pend: {} };

/* مخزن في الذاكرة لوضع العرض */
const memDb = (() => {
  const data = new Map(), subs = new Map();
  const colOf = p => p.split('/').slice(0, -1).join('/'), idOf = p => p.split('/').pop();
  const fire = c => { for (const f of subs.get(c) || []) setTimeout(f, 0); };
  const snapOf = c => { const docs = [...data].filter(([p]) => colOf(p) === c).map(([p, d]) => ({ id: idOf(p), exists: true, data: () => d, metadata: { fromCache: false } })); return { docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false } }; };
  const doc = p => ({ id: idOf(p), path: p,
    set: async d => { data.set(p, JSON.parse(JSON.stringify(d))); fire(colOf(p)); },
    update: async u => { data.set(p, { ...(data.get(p) || {}), ...JSON.parse(JSON.stringify(u)) }); fire(colOf(p)); },
    delete: async () => { data.delete(p); fire(colOf(p)); } });
  const collection = c => ({ path: c, doc: id => doc(c + '/' + (id || genId())),
    onSnapshot(next) { const f = () => next(snapOf(c)); if (!subs.has(c)) subs.set(c, new Set()); subs.get(c).add(f); setTimeout(f, 0); return () => subs.get(c).delete(f); } });
  return { doc, collection };
})();
const store = () => db || memDb;
const sSet = (p, d) => enq('s:' + p, () => store().doc(p).set(d).then(() => true));
const sUpd = (p, u) => enq('s:' + p, () => store().doc(p).update(u).then(() => true));
const sDel = p => enq('s:' + p, () => store().doc(p).delete().then(() => true));
const itemPath = id => `plans/${ST.pid}/items/${id}`;
const sortedItems = () => Object.values(ST.items).sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.at || 0) - (b.at || 0));
const planLabel = p => `${S.clients[p.clientId]?.name || 'عميل'} · ${MONTHS[+p.month.slice(5) - 1]} ${p.month.slice(0, 4)}`;
const refUrl = r => /^(https:\/\/|blob:)/.test(r.url || '') ? r.url : '';
const monthDays = m => new Date(+m.slice(0, 4), +m.slice(5), 0).getDate();
const LOGO = `<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="10" fill="#0a1550"/><g transform="translate(8.6 7.2) scale(.0335)"><circle cx="125" cy="515" r="125" fill="#fff"/><polygon points="195,150 288,0 674,640 490,640" fill="#fff"/><polygon points="220,155 288,42 357,155" fill="#00c8ff"/><polygon points="500,622 568,508 637,622" fill="#00c8ff"/></g></svg>`;

function studioMount() {
  if (!ST.unsubP) {
    ST.unsubP = store().collection('plans').onSnapshot(s => {
      ST.plans = Object.fromEntries(s.docs.map(d => [d.id, d.data()]));
      if (!ST.pid || !ST.plans[ST.pid]) {
        const cur = today().slice(0, 7);
        const list = Object.entries(ST.plans).sort((a, b) => (a[1].month === cur ? -1 : 0) - (b[1].month === cur ? -1 : 0) || (b[1].updatedAt || 0) - (a[1].updatedAt || 0));
        pickPlan(list[0]?.[0] || '');
      } else studioRender();
    }, e => toast(errMsg(e), 'err'));
  }
  studioRender();
}
function pickPlan(pid) {
  ST.unsubI?.(); ST.unsubI = null; ST.pid = pid; ST.items = {}; ST.sel = '';
  if (pid) ST.unsubI = store().collection('plans/' + pid + '/items').onSnapshot(s => {
    const next = {};
    s.docs.forEach(d => { next[d.id] = ST.saveT[d.id] && ST.items[d.id] ? ST.items[d.id] : { id: d.id, ...d.data() }; });
    ST.items = next;
    if (!ST.sel || !ST.items[ST.sel]) ST.sel = sortedItems()[0]?.id || '';
    studioRender();
  }, e => toast(errMsg(e), 'err'));
  studioRender();
}
function saveItem(id, patch, now) {
  if (!ST.items[id]) return;
  ST.items[id] = { ...ST.items[id], ...patch };
  ST.pend[id] = { ...(ST.pend[id] || {}), ...patch };
  clearTimeout(ST.saveT[id]);
  const go = async () => { const p = ST.pend[id]; delete ST.pend[id]; delete ST.saveT[id]; if (p) await sUpd(itemPath(id), p); };
  if (now) go(); else ST.saveT[id] = setTimeout(go, 600);
}

/* ---------- السلايد (نفس الشكل في المحرر وفي الـ PDF) ---------- */
function slideHtml(it, plan, i, n) {
  const f = FORMATS[it.format] || FORMATS.post, c = S.clients[plan.clientId], d = it.date ? pd(it.date) : null;
  const img = (it.refs || []).find(r => /^image\//.test(r.type || '') && refUrl(r));
  const hook = (it.blocks || []).find(b => (b.k === 'hook' || b.k === 'onscreen') && b.t?.trim())?.t || it.title || 'فكرة البوست';
  const blocks = (it.blocks || []).filter(b => b.t?.trim() && BLOCKS[b.k]);
  const links = (it.refs || []).filter(r => !/^image\//.test(r.type || ''));
  return `<section class="sl t-${plan.template || 'cosmic'}"><div class="sl-in">
    <div class="sl-info">
      <div class="sl-date"><b>${d ? d.getDate() : '—'}</b><span>${d ? d.toLocaleDateString('ar-EG', { weekday: 'long' }) : ''}<br>${d ? MONTHS[d.getMonth()] + ' ' + d.getFullYear() : ''}</span><em>${n ? `${i + 1}/${n}` : ''}</em></div>
      <div class="sl-chips"><span>${h(it.platform || '')}</span><span>${f.n}</span><span class="st" style="--sc:${PSTATUS[it.status]?.c || '#7c8db5'}">${PSTATUS[it.status]?.n || ''}</span></div>
      <h3>${h(it.title || 'من غير عنوان')}</h3>
      <div class="sl-blocks">${blocks.map(b => `<div><small>${BLOCKS[b.k].n}</small><p>${h(b.t)}</p></div>`).join('')}</div>
      ${it.caption?.trim() ? `<div class="sl-cap"><small>الكابشن</small><p>${h(it.caption)}</p>${it.tags ? `<em>${h(it.tags)}</em>` : ''}</div>` : (it.tags ? `<div class="sl-cap"><em>${h(it.tags)}</em></div>` : '')}
      ${links.length ? `<div class="sl-links"><small>ريفرنس</small>${links.slice(0, 3).map(r => `<span>${h(r.note || r.name || r.url).slice(0, 60)}</span>`).join('')}</div>` : ''}
    </div>
    <div class="sl-visw"><div class="sl-vis" style="aspect-ratio:${f.r}">${img ? `<img src="${h(refUrl(img))}" alt="">` : '<i class="sl-ph"></i>'}<div class="sl-hook">${h(hook)}</div><span class="sl-fmt">${f.n}</span></div>
      ${(it.refs || []).filter(r => /^image\//.test(r.type || '') && refUrl(r)).length > 1 ? `<div class="sl-thumbs">${it.refs.filter(r => /^image\//.test(r.type || '') && refUrl(r)).slice(1, 5).map(r => `<img src="${h(refUrl(r))}" alt="">`).join('')}</div>` : ''}</div>
  </div><footer class="sl-foot"><span class="sl-logo">${LOGO}</span><b>ASTERRA</b><span>${h(c?.name || '')}</span><span>خطة محتوى ${MONTHS[+plan.month.slice(5) - 1]} ${plan.month.slice(0, 4)}</span></footer></section>`;
}
function coverHtml(plan, items) {
  const c = S.clients[plan.clientId], cnt = {};
  items.forEach(it => cnt[it.format] = (cnt[it.format] || 0) + 1);
  return `<section class="sl t-${plan.template || 'cosmic'} sl-cover"><div class="sl-cv">
    <span class="sl-logo big">${LOGO}</span><small>ASTERRA ADV · خطة المحتوى</small>
    <h1>${MONTHS[+plan.month.slice(5) - 1]} <span>${plan.month.slice(0, 4)}</span></h1>
    <h2>${h(c?.name || '')}</h2><p>${h(c?.specialty || '')}</p>
    <div class="sl-cnt">${Object.entries(cnt).map(([k, v]) => `<div><b>${v}</b><span>${FORMATS[k]?.n || k}</span></div>`).join('')}<div><b>${items.length}</b><span>إجمالي</span></div></div>
  </div></section>`;
}
function calSlideHtml(plan, items) {
  const y = +plan.month.slice(0, 4), m = +plan.month.slice(5) - 1, off = (new Date(y, m, 1).getDay() + 1) % 7, days = monthDays(plan.month);
  const by = {}; items.forEach(it => it.date && (by[it.date] ||= []).push(it));
  const cells = Array.from({ length: off }, () => '<div class="o"></div>');
  for (let dd = 1; dd <= days; dd++) {
    const k = plan.month + '-' + pad(dd);
    cells.push(`<div><b>${dd}</b>${(by[k] || []).map(it => `<span class="f-${it.format}">${FORMATS[it.format]?.n || ''} · ${h((it.title || '').slice(0, 48))}</span>`).join('')}</div>`);
  }
  return `<section class="sl t-${plan.template || 'cosmic'} sl-calp"><div class="sl-cal-h"><h2>تقويم ${MONTHS[m]} ${y}</h2><div class="sl-leg">${Object.entries(FORMATS).map(([k, f]) => `<span class="f-${k}">${f.n}</span>`).join('')}</div></div>
   <div class="sl-cal">${WDAYS.map(w => `<i>${w}</i>`).join('')}${cells.join('')}</div>
   <footer class="sl-foot"><span class="sl-logo">${LOGO}</span><b>ASTERRA</b><span>${h(S.clients[plan.clientId]?.name || '')}</span></footer></section>`;
}
const endHtml = plan => `<section class="sl t-${plan.template || 'cosmic'} sl-cover"><div class="sl-cv"><span class="sl-logo big">${LOGO}</span>
  <h1 style="font-size:6cqw">جاهزين نبدأ؟</h1><p>راجعوا الخطة، وابعتولنا موافقتكم أو ملاحظاتكم على أي بوست.</p>
  <div class="sl-contact"><span>واتساب: 2668 466 120 20+</span><span>astrraadvertising@gmail.com</span><span>انستجرام: asterra.adv@</span></div></div></section>`;

/* ---------- واجهة الاستوديو ---------- */
VIEWS.content = {
  own: true,
  tools: () => `<h1>استوديو المحتوى<small>خطة المحتوى الشهرية لكل عميل: سلايد لكل بوست، وبتطلع PDF جاهزة تتبعت للعميل.</small></h1>`,
  body: () => `<div id="stu"><div id="stuBar" data-put></div><div class="stu-main"><aside id="stuThumbs"></aside><div id="stuStage"></div><div id="stuProps" data-put></div></div></div>`,
  mount: studioMount
};
const putF = (el, html, force) => {
  if (!force) return put(el, html);
  const a = document.activeElement;
  const key = a && el.contains(a) ? (a.dataset.fld ? `[data-fld="${a.dataset.fld}"]` : a.dataset.blk != null ? `[data-blk="${a.dataset.blk}"]` : a.id ? '#' + a.id : '') : '';
  el.innerHTML = html; el._p = null;
  if (key) $(key, el)?.focus();
};
function studioRender(force) {
  if (S.view !== 'content' || !$('#stu')) return;
  const plan = ST.plans[ST.pid], items = sortedItems(), it = ST.items[ST.sel];
  const plans = Object.entries(ST.plans).sort((a, b) => b[1].month.localeCompare(a[1].month));
  putF($('#stuBar'), `<div class="stbar">
    ${plans.length ? `<select class="sel" id="stPlan" aria-label="الخطة">${plans.map(([id, p]) => `<option value="${h(id)}" ${id === ST.pid ? 'selected' : ''}>${h(planLabel(p))}</option>`).join('')}</select>` : ''}
    <button class="btn" data-stu="newplan">+ خطة جديدة</button>
    ${plan ? `<div class="tpls" role="group" aria-label="القالب">${Object.entries(TPLS).map(([k, n]) => `<button class="tpl t-${k}${(plan.template || 'cosmic') === k ? ' on' : ''}" data-tpl="${k}" aria-pressed="${(plan.template || 'cosmic') === k}"><i></i>${n}</button>`).join('')}</div>
    <span class="sp"></span>${role() === 'manager' ? '<button class="btn r s" data-stu="delplan">مسح الخطة</button>' : ''}<button class="btn p" data-stu="pdf">تصدير الخطة PDF</button>` : ''}</div>
    ${plan ? `<div class="quick"><span>ضيف بضغطة:</span>${Object.keys(QUICK).map(k => `<button class="qb" data-quick="${k}">+ ${FORMATS[k].n}</button>`).join('')}<span class="note">${items.length} بوست في الخطة</span></div>` : ''}`, force);
  if (!plan) {
    $('#stuThumbs').innerHTML = ''; $('#stuProps').innerHTML = '';
    $('#stuStage').innerHTML = `<div class="join"><h2>ابدأ أول خطة محتوى</h2><p class="note">اختار العميل والشهر، والسيستم يجهزلك الشهر كله من باقة العميل في ثانية. بعدها كل كريتور يملا البوستات بتاعته.</p><button class="btn p" data-stu="newplan">+ خطة جديدة</button></div>`;
    return;
  }
  $('#stuThumbs').innerHTML = items.length ? items.map((x, i) => `<button class="th${x.id === ST.sel ? ' on' : ''}" data-item="${h(x.id)}"><span class="th-n">${i + 1}</span><span class="th-d">${x.date ? pd(x.date).getDate() : '—'}<small>${x.date ? pd(x.date).toLocaleDateString('ar-EG', { weekday: 'short' }) : ''}</small></span><span class="th-b"><b>${h(x.title || 'من غير عنوان')}</b><small>${FORMATS[x.format]?.n || ''} · <i style="color:${PSTATUS[x.status]?.c}">${PSTATUS[x.status]?.n || ''}</i></small></span></button>`).join('')
    : '<p class="empty">الخطة فاضية. استخدم أزرار «ضيف بضغطة» فوق.</p>';
  $('#stuStage').innerHTML = it ? slideHtml(it, plan, items.indexOf(it), items.length) : coverHtml(plan, items);
  putF($('#stuProps'), it ? propsHtml(it, items.indexOf(it), items.length) : '<p class="empty">اختار بوست من القايمة علشان تعدّله.</p>', force);
}
function propsHtml(it, i, n) {
  const req = it.reqId && S.req[it.reqId];
  return `<div class="pp">
   <div class="pph"><b>بوست ${i + 1} من ${n}</b><button class="btn s r" data-stu="delitem">مسح</button></div>
   <div class="pg"><label class="f"><span>التاريخ</span><input class="inp" type="date" data-fld="date" value="${h(it.date || '')}"></label>
    <label class="f"><span>المنصة</span><select class="sel" data-fld="platform">${PLATFORMS.map(p => `<option ${it.platform === p ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
    <label class="f"><span>الشكل</span><select class="sel" data-fld="format">${Object.entries(FORMATS).map(([k, f]) => `<option value="${k}" ${it.format === k ? 'selected' : ''}>${f.n}</option>`).join('')}</select></label></div>
   <div class="seg pst">${Object.entries(PSTATUS).map(([k, s]) => `<label style="--sc:${s.c}"><input type="radio" name="pst" value="${k}" ${it.status === k ? 'checked' : ''}>${s.n}</label>`).join('')}</div>
   <label class="f"><span>الفكرة / العنوان</span><input class="inp" data-fld="title" value="${h(it.title || '')}" placeholder="مثلاً: 3 أسباب لتساقط الشعر في الشتا"></label>
   <div class="blks">${(it.blocks || []).map((b, j) => BLOCKS[b.k] ? `<div class="blk"><header><b>${BLOCKS[b.k].n}</b><button class="x2" data-blkdel="${j}" aria-label="شيل المربع">×</button></header><textarea class="inp" data-blk="${j}" placeholder="${h(BLOCKS[b.k].ph)}">${h(b.t || '')}</textarea></div>` : '').join('')}</div>
   <div class="addblk"><span>ضيف مربع:</span>${Object.entries(BLOCKS).map(([k, b]) => `<button class="qb" data-addblk="${k}">+ ${b.n.split(' ·')[0]}</button>`).join('')}</div>
   <label class="f"><span>الكابشن</span><textarea class="inp" data-fld="caption" style="min-height:110px" placeholder="الكابشن زي ما هيتنشر">${h(it.caption || '')}</textarea></label>
   <label class="f"><span>هاشتاجات</span><input class="inp" data-fld="tags" value="${h(it.tags || '')}" placeholder="#عيادة #عناية_بالبشرة"></label>
   <div class="refs"><span class="f"><span>الريفرنس</span></span>
    <div class="files">${(it.refs || []).map((r, j) => `<div class="file">${/^image\//.test(r.type || '') && refUrl(r) ? `<a href="${h(refUrl(r))}" target="_blank" rel="noopener"><img src="${h(refUrl(r))}" alt=""></a>` : `<a href="${h(safeUrl(r.url) || '#')}" target="_blank" rel="noopener"><span class="ph">لينك</span></a>`}<span title="${h(r.note || r.name || r.url)}">${h(r.note || r.name || r.url)}</span><button class="del" data-refdel="${j}" aria-label="مسح">×</button></div>`).join('')}
     <label class="upl"><input type="file" multiple accept="image/*,video/*" data-refup="1">+ صورة / فيديو</label></div>
    <form class="reff" id="refF"><input class="inp" id="refU" dir="ltr" placeholder="https://… لينك ريل أو بوست مرجعي"><input class="inp" id="refN" placeholder="ملاحظة (اختياري)"><button class="btn s">ضيف لينك</button></form></div>
   <div class="pph">${req ? `<button class="btn s" data-open="${h(req.id)}">مربوط بطلب ${h(req.code)} · ${h(SN[req.stage]?.n || '')}</button>` : '<button class="btn s p" data-stu="toreq">حوّله لطلب تنفيذ للفريق</button>'}</div>
  </div>`;
}

/* ---------- خطة جديدة ---------- */
function newPlanForm() {
  const cs = Object.entries(S.clients).filter(([, c]) => c.active !== false);
  if (!cs.length) return toast('ضيف عميل الأول من «العملاء والباقات»', 'warn');
  const nm1 = new Date(); nm1.setMonth(nm1.getMonth() + 1);
  const def = nm1.getFullYear() + '-' + pad(nm1.getMonth() + 1);
  modal('خطة محتوى جديدة', `
   <div class="fg"><div class="f"><label for="npC">العميل</label><select class="sel" id="npC">${cs.map(([id, c]) => `<option value="${h(id)}">${h(c.name)}</option>`).join('')}</select></div>
   <div class="f"><label for="npM">الشهر</label><input class="inp" type="month" id="npM" value="${def}"></div></div>
   <div class="f"><span>القالب</span><div class="tpls big">${Object.entries(TPLS).map(([k, n], i) => `<label class="tpl t-${k}"><input type="radio" name="npT" value="${k}" ${i ? '' : 'checked'}><i></i>${n}</label>`).join('')}</div></div>
   <label class="chk"><input type="checkbox" id="npFill" checked> جهّز الشهر من باقة العميل <span class="note" id="npHint"></span></label>`,
    ['<button class="btn" data-close>إلغاء</button>', '<button class="btn p" id="npGo">اعمل الخطة</button>'], m => {
      const hint = () => { const c = S.clients[$('#npC', m).value], p = c?.pkg || {}; $('#npHint', m).textContent = `(${+p.design || 0} بوست + ${+p.reel || 0} ريل)`; };
      hint(); $('#npC', m).onchange = hint;
      $('#npGo', m).onclick = async e => {
        const clientId = $('#npC', m).value, month = $('#npM', m).value;
        if (!/^\d{4}-\d{2}$/.test(month)) return toast('اختار الشهر', 'err');
        const dup = Object.entries(ST.plans).find(([, p]) => p.clientId === clientId && p.month === month);
        if (dup) { closeModal(); pickPlan(dup[0]); return toast('الخطة دي موجودة، فتحتهالك', 'warn'); }
        e.target.disabled = true;
        const pid = 'p' + genId(), now = Date.now();
        const ok = await sSet('plans/' + pid, { clientId, month, template: $('input[name=npT]:checked', m).value, createdAt: now, updatedAt: now, by: S.uid || '' });
        if (!ok) { e.target.disabled = false; return; }
        if ($('#npFill', m).checked) {
          const p = S.clients[clientId]?.pkg || {}, seq = [], nd = +p.design || 0, nr = +p.reel || 0, tot = nd + nr;
          for (let k = 0; k < tot; k++) seq.push(Math.floor((k + 1) * nr / tot) > Math.floor(k * nr / tot) ? 'reel' : 'post');
          const days = monthDays(month);
          for (let k = 0; k < seq.length; k++) {
            const day = Math.min(days, Math.max(1, Math.round((k + .5) * days / seq.length)));
            await sSet(`plans/${pid}/items/i${genId()}`, newItem(seq[k], month + '-' + pad(day), k));
          }
        }
        closeModal(); pickPlan(pid); toast('اتعملت الخطة', 'ok');
      };
    });
}
const newItem = (format, date, k = 0) => ({ date, platform: PLATFORMS[0], format, title: '', blocks: QUICK[format].map(b => ({ k: b, t: '' })), caption: '', tags: '', refs: [], status: 'idea', at: Date.now() + k, by: S.uid || '' });

/* ---------- أحداث الاستوديو ---------- */
document.addEventListener('click', async e => {
  const t = e.target;
  if (!t.closest('#stu') && !t.closest('[data-stu]')) return;
  const plan = ST.plans[ST.pid], it = ST.items[ST.sel];
  const a = t.closest('[data-stu]')?.dataset.stu;
  if (a === 'newplan') return newPlanForm();
  if (a === 'pdf') return exportPlan();
  if (a === 'delplan' && plan) {
    if (!await ask(`تمسح خطة «${planLabel(plan)}» بكل البوستات اللي فيها؟`, 'امسح')) return;
    const pid = ST.pid; for (const id of Object.keys(ST.items)) await sDel(`plans/${pid}/items/${id}`);
    await sDel('plans/' + pid); pickPlan(''); return;
  }
  if (a === 'delitem' && it) { if (!await ask('تمسح البوست ده؟', 'امسح')) return; const id = it.id; delete ST.items[id]; ST.sel = sortedItems()[0]?.id || ''; studioRender(true); sDel(itemPath(id)); return; }
  if (a === 'toreq' && it && plan) {
    const type = ['reel', 'story'].includes(it.format) ? 'reel' : 'design', now = Date.now();
    const dl = it.date ? (() => { const d = pd(it.date); d.setDate(d.getDate() - 2); const v = ymd(d); return v < today() ? today() : v; })() : addDays(sla(type));
    const brief = [it.title, ...(it.blocks || []).filter(b => b.t?.trim()).map(b => `- ${BLOCKS[b.k]?.n}: ${b.t}`), it.caption ? `- الكابشن: ${it.caption}` : '', it.tags ? `- هاشتاجات: ${it.tags}` : '', `- ميعاد النشر: ${fmtDay(it.date)} على ${it.platform}`].filter(Boolean).join('\n');
    const doc = { title: it.title || (FORMATS[it.format]?.n + ' ' + fmtDay(it.date)), type, clientId: plan.clientId, brief, fields: type === 'reel' ? {} : { platform: it.format === 'carousel' ? 'كاروسيل' : it.format === 'story' ? 'ستوري' : 'بوست انستجرام' }, links: (it.refs || []).map(r => safeUrl(r.url)).filter(Boolean).join(' '), deadline: dl, priority: 'normal', assignee: '', assignedAt: null, code: nextCode(), stage: 'new', createdBy: S.uid || '', createdAt: now, updatedAt: now, stageAt: now, doneAt: null, revisions: 0, files: (it.refs || []).filter(r => r.id).map(r => ({ ...r, kind: 'ref' })), checklist: [], log: [{ by: S.uid || '', at: now, t: 'اتعمل من استوديو المحتوى' }] };
    const rid = await api.addReq(doc);
    if (rid) { saveItem(it.id, { reqId: rid }, true); studioRender(true); toast(`اتعمل طلب ${doc.code} للفريق`, 'ok'); }
    return;
  }
  const tp = t.closest('[data-tpl]'); if (tp && plan) { sUpd('plans/' + ST.pid, { template: tp.dataset.tpl, updatedAt: Date.now() }); ST.plans[ST.pid] = { ...plan, template: tp.dataset.tpl }; studioRender(true); return; }
  const q = t.closest('[data-quick]');
  if (q && plan) {
    const items = sortedItems(), last = items.at(-1)?.date;
    let date = plan.month + '-01';
    if (last) { const d = pd(last); d.setDate(d.getDate() + 2); date = ymd(d) > plan.month + '-' + pad(monthDays(plan.month)) ? last : ymd(d); }
    const id = 'i' + genId(), d = newItem(q.dataset.quick, date);
    ST.items[id] = { id, ...d }; ST.sel = id; studioRender(true);
    sSet(itemPath(id), d);
    setTimeout(() => $('#stuProps [data-fld=title]')?.focus(), 30);
    return;
  }
  const th = t.closest('[data-item]'); if (th) { ST.sel = th.dataset.item; studioRender(true); return; }
  if (!it) return;
  const ab = t.closest('[data-addblk]');
  if (ab) { saveItem(it.id, { blocks: [...(it.blocks || []), { k: ab.dataset.addblk, t: '' }] }, true); studioRender(true); setTimeout(() => { const l = $$('#stuProps [data-blk]'); l.at(-1)?.focus(); }, 30); return; }
  const bd = t.closest('[data-blkdel]'); if (bd) { saveItem(it.id, { blocks: it.blocks.filter((_, j) => j !== +bd.dataset.blkdel) }, true); studioRender(true); return; }
  const rd = t.closest('[data-refdel]');
  if (rd) { e.preventDefault(); const r = it.refs[+rd.dataset.refdel]; saveItem(it.id, { refs: it.refs.filter((_, j) => j !== +rd.dataset.refdel) }, true); studioRender(true); if (r?.id && assets && !S.demo) assets.delete(r.id).catch(() => {}); }
});
document.addEventListener('input', e => {
  const t = e.target, it = ST.items[ST.sel];
  if (!it || !t.closest('#stuProps')) return;
  if (t.dataset.fld && t.tagName !== 'SELECT' && t.type !== 'date') saveItem(it.id, { [t.dataset.fld]: t.value.slice(0, 5000) });
  else if (t.dataset.blk != null) saveItem(it.id, { blocks: it.blocks.map((b, j) => j === +t.dataset.blk ? { ...b, t: t.value.slice(0, 3000) } : b) });
  else return;
  const plan = ST.plans[ST.pid], items = sortedItems();
  $('#stuStage').innerHTML = slideHtml(ST.items[ST.sel], plan, items.indexOf(ST.items[ST.sel]), items.length);
  const thb = $(`#stuThumbs [data-item="${CSS.escape(it.id)}"] b`); if (thb) thb.textContent = ST.items[ST.sel].title || 'من غير عنوان';
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'stPlan') { pickPlan(t.value); t.blur(); return; }
  const it = ST.items[ST.sel];
  if (!it || !t.closest('#stuProps')) return;
  if (t.name === 'pst') { saveItem(it.id, { status: t.value }, true); studioRender(true); }
  else if (t.dataset.fld && (t.tagName === 'SELECT' || t.type === 'date')) { saveItem(it.id, { [t.dataset.fld]: t.value }, true); studioRender(true); }
  else if (t.dataset.refup) {
    const files = [...t.files]; t.value = ''; const added = [];
    for (const f of files) {
      if (f.size > 32 * 1048576) { toast(`«${f.name}» أكبر من 32 ميجا`, 'err'); continue; }
      if (!assets || S.demo) { added.push({ url: URL.createObjectURL(f), name: f.name, type: f.type, note: '' }); continue; }
      try { toast('بيترفع ' + f.name + '…'); const a = await assets.upload(f); added.push({ id: a.id, url: a.url, name: f.name.slice(0, 120), type: f.type, note: '' }); }
      catch { toast(`ما اترفعش «${f.name}»`, 'err'); }
    }
    if (added.length) { saveItem(it.id, { refs: [...(ST.items[it.id].refs || []), ...added] }, true); studioRender(true); }
  }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'refF') return; e.preventDefault();
  const it = ST.items[ST.sel], u = $('#refU').value.trim(), n = $('#refN').value.trim();
  if (!it) return;
  if (!safeUrl(u)) return toast('اكتب لينك يبدأ بـ https://', 'warn');
  saveItem(it.id, { refs: [...(it.refs || []), { url: u, name: u, type: 'link', note: n.slice(0, 120) }] }, true); studioRender(true);
});

/* ---------- تصدير PDF ---------- */
async function exportPlan() {
  const plan = ST.plans[ST.pid]; if (!plan) return;
  for (const id of Object.keys(ST.saveT)) { clearTimeout(ST.saveT[id]); const p = ST.pend[id]; delete ST.pend[id]; delete ST.saveT[id]; if (p) sUpd(itemPath(id), p); }
  const items = sortedItems();
  let root = $('#printRoot');
  if (!root) { root = document.createElement('div'); root.id = 'printRoot'; document.body.append(root); }
  root.innerHTML = coverHtml(plan, items) + calSlideHtml(plan, items) + items.map((it, i) => slideHtml(it, plan, i, items.length)).join('') + endHtml(plan);
  document.body.classList.add('printing');
  await Promise.all([...root.querySelectorAll('img')].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; setTimeout(r, 4000); })));
  try { await document.fonts?.ready; } catch {}
  const old = document.title;
  document.title = `خطة محتوى ${S.clients[plan.clientId]?.name || ''} ${MONTHS[+plan.month.slice(5) - 1]} ${plan.month.slice(0, 4)}`;
  toast('في نافذة الطباعة اختار «Save as PDF» أو «حفظ كـ PDF»');
  setTimeout(() => { window.print(); document.title = old; }, 250);
}
addEventListener('afterprint', () => { document.body.classList.remove('printing'); const r = $('#printRoot'); if (r) r.innerHTML = ''; });

/* ============ Supabase: قاعدة البيانات والملفات وتسجيل الدخول ============ */
const genId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
function makeDb(sb) {
  const cache = {};
  const colOf = p => p.split('/').slice(0, -1).join('/');
  const idOf = p => p.split('/').pop();
  const ent = c => cache[c] ||= { rows: new Map(), subs: new Set(), loaded: false, t: 0 };
  const emit = c => { const e = cache[c]; if (e) for (const s of e.subs) s.fire(); };
  async function load(c) {
    const e = ent(c);
    const { data, error } = await sb.from('docs').select('id,data').eq('col', c).limit(5000);
    if (error) { for (const s of e.subs) s.err?.({ code: 'unavailable', message: error.message }); return; }
    e.rows = new Map(data.map(r => [r.id, r.data])); e.loaded = true; emit(c);
  }
  const sched = c => { const e = cache[c]; if (!e || !e.subs.size) return; clearTimeout(e.t); e.t = setTimeout(() => load(c), 250); };
  sb.channel('docs-live').on('postgres_changes', { event: '*', schema: 'public', table: 'docs' }, p => {
    const path = p.new?.path || p.old?.path; if (path) sched(colOf(path));
  }).subscribe();
  addEventListener('focus', () => Object.keys(cache).forEach(sched));
  setInterval(() => Object.keys(cache).forEach(sched), 15000);
  function query(c, ord, lim) {
    return {
      orderBy: (k, d) => query(c, [k, d || 'asc'], lim),
      limit: n => query(c, ord, n),
      onSnapshot(next, err) {
        const e = ent(c);
        const sub = { err, fire() {
          let docs = [...e.rows.entries()].map(([id, data]) => ({ id, exists: true, data: () => data, metadata: { fromCache: false, hasPendingWrites: false } }));
          if (ord) { const [k, d] = ord; docs.sort((a, b) => { const x = a.data()[k], y = b.data()[k]; return (x > y ? 1 : x < y ? -1 : 0) * (d === 'desc' ? -1 : 1); }); }
          if (lim) docs = docs.slice(0, lim);
          next({ docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false, hasPendingWrites: false } });
        } };
        e.subs.add(sub);
        if (e.loaded) sub.fire(); else load(c);
        return () => e.subs.delete(sub);
      }
    };
  }
  const chk = r => { if (r.error) throw { code: /42501|row-level|permission/i.test(r.error.code + r.error.message) ? 'invalid_argument' : 'unavailable', message: r.error.message }; };
  function doc(path) {
    const c = colOf(path), id = idOf(path);
    const wrap = async (optimistic, call) => {
      const e = ent(c), prev = e.rows.get(id);
      optimistic(e, prev); emit(c);
      try { chk(await call()); sched(c); }
      catch (x) { if (prev === undefined) e.rows.delete(id); else e.rows.set(id, prev); emit(c); throw x; }
    };
    return {
      id, path,
      set: data => wrap(e => e.rows.set(id, data), () => sb.from('docs').upsert({ path, col: c, id, data })),
      update: p => wrap((e, prev) => prev && e.rows.set(id, { ...prev, ...p }), () => sb.rpc('doc_merge', { p_path: path, p_patch: p })),
      delete: () => wrap(e => e.rows.delete(id), () => sb.from('docs').delete().eq('path', path)),
      onSnapshot: (next, err) => query(c).onSnapshot(s => {
        const d = s.docs.find(x => x.id === id);
        next(d || { id, exists: false, data: () => undefined, metadata: { fromCache: false, hasPendingWrites: false } });
      }, err)
    };
  }
  function collection(c) {
    return { ...query(c), path: c, doc: id => doc(c + '/' + (id || genId())), add: async data => { const r = doc(c + '/' + genId()); await r.set(data); return r; } };
  }
  return { doc, collection };
}
function makeAssets(sb) {
  const B = sb.storage.from('files');
  return {
    async upload(file) {
      const ext = (file.name.split('.').pop() || 'bin').replace(/[^\w]/g, '').slice(0, 8) || 'bin';
      const path = `${S.uid}/${genId()}.${ext}`;
      const { error } = await B.upload(path, file, { contentType: file.type || undefined, upsert: false });
      if (error) throw { message: error.message };
      return { id: path, url: B.getPublicUrl(path).data.publicUrl, sizeBytes: file.size, contentType: file.type };
    },
    async delete(id) { await B.remove([id]); }
  };
}

/* شاشة الدخول */
const AUTH_ERR = m => /invalid login/i.test(m) ? 'الإيميل أو الباسورد غلط.' : /already registered|already been registered/i.test(m) ? 'الإيميل ده عنده حساب بالفعل، ادخل بيه.'
  : /not confirmed/i.test(m) ? 'لازم تأكد الإيميل الأول: افتح الرسالة اللي وصلتلك ودوس على اللينك.' : /password/i.test(m) && /6|short|least/i.test(m) ? 'الباسورد لازم يكون 6 حروف على الأقل.'
  : /rate|too many/i.test(m) ? 'محاولات كتير، استنى شوية وجرّب تاني.' : 'حصلت مشكلة: ' + m;
function showAuth(mode = 'login') {
  S.ready = false; S.authMode = mode; renderNav(); put($('#vt'), '');
  const reset = mode === 'reset', up = mode === 'signup';
  $('#vb').innerHTML = `<form class="join" id="authF" novalidate>
   <div style="display:flex;gap:12px;align-items:center"><img src="assets/logo-navy.png" alt="Asterra ADV" class="auth-logo lt"><img src="assets/logo-white.png" alt="" class="auth-logo dk">
   <div><h2>${reset ? 'اختار باسورد جديد' : up ? 'اعمل حساب جديد' : 'ادخل على أستيرا هَب'}</h2><span class="note">نظام استلام ومتابعة الشغل لعملاء وفريق أستيرا.</span></div></div>
   ${reset ? '' : `<div class="seg"><label><input type="radio" name="am" value="login" ${up ? '' : 'checked'}>عندي حساب</label><label><input type="radio" name="am" value="signup" ${up ? 'checked' : ''}>حساب جديد</label></div>
   <div class="f"><label for="aEmail">الإيميل</label><input class="inp" id="aEmail" type="email" dir="ltr" autocomplete="email" value="${h(S.authEmail || '')}"></div>`}
   <div class="f"><label for="aPass">${reset ? 'الباسورد الجديد' : 'الباسورد'}</label><input class="inp" id="aPass" type="password" dir="ltr" autocomplete="${up || reset ? 'new-password' : 'current-password'}"></div>
   <p class="note" id="aMsg" role="status" style="margin:0"></p>
   <button class="btn p" type="submit">${reset ? 'احفظ الباسورد' : up ? 'اعمل الحساب' : 'ادخل'}</button>
   ${mode === 'login' ? '<button type="button" class="btn" id="aForgot">نسيت الباسورد</button>' : ''}</form>`;
  setTimeout(() => $(reset ? '#aPass' : '#aEmail')?.focus(), 30);
}
document.addEventListener('change', e => { if (e.target.name === 'am') { S.authEmail = $('#aEmail')?.value || ''; showAuth(e.target.value); } });
document.addEventListener('submit', async e => {
  if (e.target.id !== 'authF') return;
  e.preventDefault();
  const sb = S.sb, mode = S.authMode, msg = $('#aMsg'), btn = $('#authF button[type=submit]');
  const email = $('#aEmail')?.value.trim(), pass = $('#aPass').value;
  if (mode !== 'reset' && !/^\S+@\S+\.\S+$/.test(email || '')) { msg.textContent = 'اكتب إيميل صحيح.'; return; }
  if (pass.length < 6) { msg.textContent = 'الباسورد لازم يكون 6 حروف على الأقل.'; return; }
  btn.disabled = true; msg.textContent = 'لحظة…';
  const back = location.origin + location.pathname;
  let r;
  if (mode === 'reset') r = await sb.auth.updateUser({ password: pass });
  else if (mode === 'signup') r = await sb.auth.signUp({ email, password: pass, options: { emailRedirectTo: back } });
  else r = await sb.auth.signInWithPassword({ email, password: pass });
  btn.disabled = false;
  if (r.error) { msg.textContent = AUTH_ERR(r.error.message || ''); return; }
  if (mode === 'signup' && !r.data.session) { msg.textContent = 'بعتنالك إيميل تأكيد. افتحه ودوس على اللينك، وبعدها ارجع هنا وادخل.'; return; }
  location.replace(back);
});
document.addEventListener('click', async e => {
  if (e.target.id === 'aForgot') {
    const email = $('#aEmail').value.trim(), msg = $('#aMsg');
    if (!/^\S+@\S+\.\S+$/.test(email)) { msg.textContent = 'اكتب إيميلك الأول، وبعدين دوس «نسيت الباسورد».'; return; }
    const { error } = await S.sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    msg.textContent = error ? AUTH_ERR(error.message) : 'بعتنالك لينك تغيير الباسورد على الإيميل.';
  }
  if (e.target.closest('#logout')) { await S.sb?.auth.signOut(); location.replace(location.origin + location.pathname); }
});

async function initSupabase(cfg) {
  const sb = window.supabase.createClient(cfg.url, cfg.anonKey);
  S.sb = sb;
  sb.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') setTimeout(() => showAuth('reset'), 0); });
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { showAuth('login'); return; }
  S.uid = session.user.id;
  db = makeDb(sb); assets = makeAssets(sb); sample = null; downloads = null;
  const got = { r: false, m: false, c: false };
  const loadT = setTimeout(() => { if (!S.ready) { S.err = 'مش قادر أوصل للبيانات دلوقتي. اتأكد من النت وجرّب تاني.'; S.ready = true; route(true); } }, 10000);
  const ready = () => { if (got.r && got.m && got.c && !S.ready && S.authMode !== 'reset') { clearTimeout(loadT); S.ready = true; S.err = ''; route(true); } };
  const onErr = e => { if (S.errShown) return; S.errShown = true; clearTimeout(loadT); S.err = /permission denied/i.test(e?.message || '') ? 'قاعدة البيانات ناقصها خطوة الصلاحيات (grant) في Supabase. شغّل كود الصلاحيات في SQL Editor واعمل ريفريش.' : 'حصلت مشكلة في الاتصال بالبيانات: ' + (e?.message || ''); S.ready = true; renderNav(); put($('#vb'), `<div class="join"><h2>مش قادر أوصل للبيانات</h2><p class="note">${h(S.err)}</p></div>`); };
  db.collection('members').onSnapshot(s => {
    S.members = Object.fromEntries(s.docs.map(d => [d.id, d.data()]));
    const me = S.members[S.uid];
    S.isMgr = !!me && me.kind === 'manager' && me.status === 'active';
    S.isOwner = S.isMgr && me.owner === true;
    got.m = true; if (S.ready) renderAll(); else ready();
    if (S.isMgr || (me && me.status === 'active' && me.kind !== 'client')) subscribeChat();
  }, onErr);
  db.collection('requests').onSnapshot(s => {
    S.req = Object.fromEntries(s.docs.map(d => [d.id, { id: d.id, ...d.data() }]));
    got.r = true; if (S.ready) renderAll(); else ready();
  }, onErr);
  db.collection('clients').onSnapshot(s => {
    S.clients = Object.fromEntries(s.docs.map(d => [d.id, d.data()]));
    got.c = true; if (S.ready) renderAll(); else ready();
  }, onErr);
  db.doc('settings/main').onSnapshot(s => { S.settings = s.exists ? s.data() : {}; if (S.ready) renderAll(); }, () => {});
}
const CFG = window.ASTERRA_CONFIG || {};
if (CFG.url && CFG.anonKey && window.supabase) initSupabase(CFG).catch(e => { S.err = 'مش قادر أوصل لقاعدة البيانات: ' + (e?.message || ''); startDemo(); });
else startDemo();
}
