// يولّد صفحات الوظايف: careers/index.html + careers/<id>/index.html لكل وظيفة
// التشغيل: node tools/build-careers.js
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const root = path.join(__dirname, '..');
const jobsSrc = fs.readFileSync(path.join(root, 'careers/jobs.js'), 'utf8');
const ctx = { window: {} }; vm.runInNewContext(jobsSrc, ctx);
const JOBS = ctx.window.ASTERRA_JOBS;
const tpl = fs.readFileSync(path.join(__dirname, 'careers.template.html'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, 'careers.css'), 'utf8');
const ver = crypto.createHash('sha1').update(jobsSrc).digest('hex').slice(0, 8);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const SITE = 'https://asterraadv.com';

function head({ title, desc, url, img, ogTitle, ogDesc, job, ld }) {
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}">`,
    `<link rel="canonical" href="${url}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:title" content="${esc(ogTitle || title)}">`,
    `<meta property="og:description" content="${esc(ogDesc || desc)}">`,
    `<meta property="og:image" content="${img}">`,
    `<meta name="twitter:image" content="${img}">`,
    job ? `<script>window.ASTERRA_JOB=${JSON.stringify(job)}</script>` : '',
    ld ? `<script type="application/ld+json">${JSON.stringify(ld)}</script>` : ''
  ].filter(Boolean).join('\n');
}
const page = h => tpl.replace('{{HEAD}}', h).replace('{{CSS}}', css).replace(/\{\{VER\}\}/g, ver);

const titles = JOBS.map(j => j.short).join('، ');
fs.writeFileSync(path.join(root, 'careers/index.html'), page(head({
  title: 'وظايف ASTERRA ADV — اشتغل معانا في التسويق',
  desc: `وظايف مفتوحة في ASTERRA ADV، وكالة تسويق في إسكندرية: ${titles}. اختار وظيفتك وقدّم في دقيقتين.`,
  ogTitle: 'وظايف مفتوحة في ASTERRA ADV', ogDesc: `${titles}. اختار وظيفتك وقدّم في دقيقتين.`,
  url: `${SITE}/careers/`, img: `${SITE}/assets/careers/og-all.jpg`
})));

for (const j of JOBS) {
  const dir = path.join(root, 'careers', j.id); fs.mkdirSync(dir, { recursive: true });
  const ld = j.id === 'sales' ? {
    '@context': 'https://schema.org', '@type': 'JobPosting', title: 'Sales Representative (Remote, Part-time, Commission)',
    description: '<p>Call doctors and clinics from a daily lead list provided by ASTERRA ADV, present our marketing services (branding, reels, social media, paid ads, websites) and close deals. Remote, part-time, commission on every closed deal.</p>',
    datePosted: '2026-12-23', validThrough: '2027-03-31', employmentType: ['PART_TIME', 'CONTRACTOR'], jobLocationType: 'TELECOMMUTE',
    applicantLocationRequirements: { '@type': 'Country', name: 'Egypt' },
    hiringOrganization: { '@type': 'Organization', name: 'ASTERRA ADV', sameAs: `${SITE}/`, logo: `${SITE}/assets/logo-navy.png` }, directApply: true
  } : null;
  fs.writeFileSync(path.join(dir, 'index.html'), page(head({
    title: `مطلوب ${j.title} | ASTERRA ADV`,
    desc: `${j.blurb} ${j.terms || ''} قدّم في دقيقتين على وظيفة ${j.title} في ASTERRA ADV.`.replace(/\s+/g, ' '),
    ogTitle: `مطلوب ${j.title} — ASTERRA ADV`, ogDesc: `${j.tags.join(' · ')}. قدّم في دقيقتين.`,
    url: `${SITE}/careers/${j.id}/`, img: `${SITE}/assets/careers/og-${j.id}.jpg`, job: j.id, ld
  })));
}
console.log('built', 1 + JOBS.length, 'pages, v=' + ver);
