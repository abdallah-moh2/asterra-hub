// بيانات تجريبية: بتظهر في وضع العرض بس، ونفس البيانات اتحطت في قاعدة البيانات علامة sample:true
window.ASTERRA_DEMO = function (now) {
  const pad = n => String(n).padStart(2, '0');
  const day = n => { const d = new Date(now); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const t = h => now - h * 3600e3;
  const PK = { design: 10, reel: 8, script: 4, campaign: 1, photo: 1, social: 1, web: 0, strategy: 1 };
  const clients = {
    c_hala: { name: 'عيادة د. هالة للجلدية', specialty: 'جلدية وتجميل', phone: '201000000001', color: '#d6127e', pkg: PK, notes: 'بتحب الألوان الهادية والخطوط الرفيعة.', active: true, sample: true },
    c_smile: { name: 'مركز سمايل لطب الأسنان', specialty: 'أسنان', phone: '201000000002', color: '#00a3c4', pkg: { ...PK, design: 12, reel: 6 }, notes: 'لازم اللوجو في كل تصميم تحت على الشمال.', active: true, sample: true },
    c_ortho: { name: 'د. أحمد فوزي للعظام', specialty: 'عظام ومفاصل', phone: '201000000003', color: '#f08c00', pkg: { ...PK, design: 8, reel: 8, campaign: 2 }, notes: '', active: true, sample: true }
  };
  const R = [
    ['design', 'c_hala', 'بوست توعية: الفرق بين الإكزيما والصدفية', 'progress', 1, 'normal', 30, 't1', 0, { platform: 'كاروسيل', size: '1080×1350', count: '5' }],
    ['reel', 'c_hala', 'ريل: يوم في العيادة', 'review', 2, 'high', 70, 't2', 0, { duration: '30 ثانية', footage: 'محتاجة تصوير', script: 'نكتبه إحنا' }],
    ['design', 'c_smile', 'كاروسيل عروض تبييض الأسنان', 'client', 1, 'normal', 50, 't1', 0, { platform: 'كاروسيل', size: '1080×1350', count: '4' }],
    ['campaign', 'c_smile', 'حملة رسائل واتساب لزراعة الأسنان', 'brief', 3, 'high', 8, '', 0, { goal: 'رسائل واتساب', budget: '15000', days: '30', ads: 'ميتا (فيسبوك وانستجرام)' }],
    ['script', 'c_ortho', 'سيناريو ريل: إمتى تروح لدكتور العظام؟', 'new', 2, 'normal', 3, '', 0, { format: 'ريل', tone: 'علمي مبسط', length: '45 ثانية' }],
    ['design', 'c_ortho', 'ستوري مواعيد العيادة الجديدة', 'done', 0, 'normal', 120, 't1', 0, { platform: 'ستوري', size: '1080×1920', count: '1' }],
    ['reel', 'c_smile', 'ريل قبل وبعد تقويم الأسنان', 'revision', 0, 'urgent', 140, 't2', 1, { duration: '15 ثانية', footage: 'موجودة عندنا', script: 'جاهز' }],
    ['photo', 'c_hala', 'جلسة تصوير للفريق والعيادة', 'new', 9, 'normal', 5, '', 0, { shoot: 'المكان', place: 'المعادي، شارع 9' }],
    ['social', 'c_ortho', 'خطة محتوى شهر يناير', 'progress', 4, 'high', 40, 't3', 0, { month: 'يناير', posts: '16', pages: 'فيسبوك وانستجرام' }],
    ['design', 'c_smile', 'هوية بصرية لفرع التجمع', 'brief', 6, 'high', 20, 't1', 0, { platform: 'هوية بصرية' }],
    ['web', 'c_hala', 'صفحة حجز مواعيد أونلاين', 'progress', 12, 'normal', 160, '', 0, { kind: 'نظام حجز مواعيد', pages: 'الرئيسية، الخدمات، الحجز، التواصل' }],
    ['design', 'c_hala', 'بوست: نصايح للعناية بالبشرة في الشتا', 'done', -1, 'normal', 200, 't1', 1, { platform: 'بوست انستجرام', size: '1080×1080', count: '1' }],
    ['reel', 'c_ortho', 'ريل: 3 تمارين لآلام الركبة', 'client', -1, 'high', 96, 't2', 0, { duration: '60 ثانية', footage: 'محتاجة تصوير', script: 'نكتبه إحنا' }],
    ['strategy', 'c_ortho', 'استراتيجية الربع الأول 2027', 'new', 7, 'normal', 1, '', 0, { period: 'ربع سنة' }],
    ['script', 'c_hala', 'سيناريو 4 ريلز عن الليزر', 'review', 1, 'normal', 36, 't3', 0, { format: 'ريل', tone: 'ودود وقريب', length: '30 ثانية' }]
  ];
  const BR = {
    design: 'محتاجين تصميم بنفس ستايل البوستات اللي فاتت.\n- الألوان من هوية العميل\n- النص بالعامية المهذبة\n- اللوجو ورقم الحجز تحت',
    reel: 'ريل قصير بإيقاع سريع.\n- أول 3 ثواني فيها hook واضح\n- ترجمة على الشاشة\n- CTA في الآخر: احجز على واتساب',
    script: 'سيناريو بلغة بسيطة يفهمها المريض العادي، من غير مصطلحات معقدة.',
    campaign: 'العميل عاوز يزود الحجوزات الشهر الجاي. المنطقة: القاهرة الجديدة ومدينة نصر.',
    photo: 'تصوير المكان من جوه وبرّه + صورة جماعية للفريق باللبس الطبي.',
    social: 'خطة الشهر: 16 بوست + 8 ريلز موزعين على الأسبوع، مع مناسبات الشهر.',
    web: 'صفحة بسيطة فيها الخدمات والأسعار وفورم حجز يوصل على واتساب.',
    strategy: 'مراجعة نتايج الربع اللي فات وخطة الأهداف والمحتوى والإعلانات للربع الجاي.'
  };
  const requests = {};
  R.forEach((r, i) => {
    const [type, clientId, title, stage, dl, priority, ageH, who, revs, fields] = r;
    const created = t(ageH);
    const id = 'r' + (1001 + i);
    requests[id] = {
      code: 'AST-' + (1001 + i), title, type, clientId, brief: BR[type], fields, links: '',
      deadline: day(dl), priority, stage, assignee: who, createdBy: '', createdAt: created,
      updatedAt: t(Math.max(0, ageH / 3)), stageAt: t(Math.max(1, ageH / 3)),
      doneAt: stage === 'done' ? t(Math.max(1, ageH / 4)) : null, revisions: revs, files: [],
      checklist: stage === 'progress' || stage === 'review' ? [{ t: 'مراجعة البريف مع العميل', d: true }, { t: 'أول مسودة', d: stage === 'review' }, { t: 'مراجعة داخلية', d: false }] : [],
      log: [{ by: '', at: created, t: 'اتعمل الطلب' }], sample: true
    };
  });
  return { clients, requests };
};
