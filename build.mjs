// Static site generator for The Flight Deck. Run: node build.mjs  -> writes ./dist
// Content lives in ./content/*.json (Sanity sync overwrites articles/resources, see scripts/fetch-content.mjs)
import fs from 'node:fs';
import path from 'node:path';

const read = (p, d) => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : d);
const site = read('content/site.json');
const cats = read('content/categories.json');
const careers = read('content/careers.json');
const articles = read('content/articles.json', []);
const resources = read('content/resources.json', []); // {title, subject, type, url, description}
const dgcaCats = cats.filter((c) => c.dgca);
const DIST = 'dist';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const jsonForScript = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

const ICONS = {
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  cloud: '<path d="M7 18a4 4 0 010-8 5.5 5.5 0 0110.6 1.2A3.4 3.4 0 0117 18z"/>',
  doc: '<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  mic: '<path d="M12 14a3 3 0 003-3V6a3 3 0 00-6 0v5a3 3 0 003 3zM5 11a7 7 0 0014 0M12 18v3"/>',
  plane: '<path d="M3 12l18-8-6 16-3-7z"/>',
};
const svg = (inner, cls = '', sw = 1.5) =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
const ARROW = svg('<path d="M5 12h14M13 6l6 6-6 6"/>', '', 2.2);
const DOC_ICON = svg('<path d="M4 4h12l4 4v12H4zM16 4v4h4M8 12h8M8 16h5"/>');

// ---------- paths ----------
const up = (depth) => '../'.repeat(depth);
const NAV = [
  ['home', 'Home', 'index.html'],
  ['learn', 'Learn', 'learn/index.html'],
  ['dgca', 'DGCA Preparation', 'dgca/index.html'],
  ['careers', 'Aviation Careers', 'careers.html'],
  ['community', 'Community', 'community.html'],
  ['about', 'About', 'about.html'],
  ['contact', 'Contact', 'contact.html'],
];
const clean = (file) => '/' + file.replace(/index\.html$/, '').replace(/\.html$/, '');

function header(depth, current) {
  const p = up(depth);
  return `<a class="skip" href="#main">Skip to content</a>
<header class="site"><div class="wrap nav">
  <a class="brand" href="${p}index.html" aria-label="The Flight Deck, home"><img src="${p}assets/logo.png" alt="The Flight Deck: Fly, Learn, Grow" width="56" height="56"></a>
  <button class="burger" id="burger" aria-label="Open menu" aria-expanded="false" aria-controls="menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
  <nav class="menu" id="menu" aria-label="Primary">
    ${NAV.map(([k, l, f]) => `<a class="link" href="${p}${f}"${k === current ? ' aria-current="page"' : ''}>${l}</a>`).join('\n    ')}
    <a class="btn btn-primary" href="${p}learn/index.html">Explore Aviation ${ARROW}</a>
  </nav>
</div></header>`;
}

function footer(depth) {
  const p = up(depth);
  return `<footer class="site" id="footer"><div class="wrap">
  <div class="foot">
    <div>
      <img src="${p}assets/logo.png" alt="The Flight Deck logo" width="96" height="96" loading="lazy">
      <p class="tag">Fly. Learn. Grow.</p>
      <p>An aviation education and community platform for aspiring pilots, student pilots and aviation enthusiasts.</p>
    </div>
    <div><h4>Quick links</h4><ul>
      ${NAV.map(([, l, f]) => `<li><a href="${p}${f}">${l}</a></li>`).join('')}
      <li><a href="${p}practice.html">Practice (access code)</a></li>
    </ul></div>
    <div><h4>Learn</h4><ul>${cats.map((c) => `<li><a href="${p}learn/${c.slug}.html">${esc(c.name)}</a></li>`).join('')}</ul></div>
    <div><h4>Connect</h4><ul>
      <li><a href="${site.instagram}" target="_blank" rel="noopener">Instagram · ${site.instagramHandle}</a></li>
      <li><a href="${site.community}" target="_blank" rel="noopener">WhatsApp Community</a></li>
      <li><a href="${p}contact.html">Contact</a></li>
      <li><a href="mailto:${site.email}">${site.email}</a></li>
    </ul></div>
  </div>
  <div class="legal">
    <span>© ${new Date().getFullYear()} The Flight Deck. All rights reserved.</span>
    <span><a href="${p}privacy.html">Privacy Policy</a> · <a href="${p}terms.html">Terms and Conditions</a></span>
  </div>
</div></footer>`;
}

function page({ file, title, desc, body, current = '', noindex = false, script = '', jsonld = '' }) {
  const depth = file.split('/').length - 1;
  const p = up(depth);
  const full = file === 'index.html' ? site.title || `${site.name}: ${site.tagline}` : `${title} | ${site.name}`;
  const url = site.url + (clean(file) === '/' ? '' : clean(file));
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
${noindex ? '<meta name="robots" content="noindex">' : ''}
<meta name="theme-color" content="#051D49">
<meta property="og:site_name" content="${site.name}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${site.url}/assets/logo.png">
<meta name="twitter:card" content="summary">
<link rel="icon" type="image/png" href="${p}assets/favicon.png">
<link rel="apple-touch-icon" href="${p}assets/logo.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@500;600;700;800&family=Inter:wght@400;500;600&family=Source+Serif+4:opsz,wght@8..60,400;8..60,600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${p}assets/site.css">
${jsonld ? `<script type="application/ld+json">${jsonld}</script>` : ''}
</head>
<body>
${header(depth, current)}
<main id="main">
${body}
</main>
${footer(depth)}
<script src="${p}assets/site.js"></script>
${script}
</body>
</html>
`;
  fs.mkdirSync(path.dirname(path.join(DIST, file)), { recursive: true });
  fs.writeFileSync(path.join(DIST, file), html);
  pages.push(file);
}
const pages = [];

// ---------- building blocks ----------
const crumbs = (items) =>
  `<ol class="crumbs" aria-label="Breadcrumb">${items.map(([l, h], i) => `<li>${h && i < items.length - 1 ? `<a href="${h}">${l}</a>` : `<span${i === items.length - 1 ? ' aria-current="page"' : ''}>${l}</span>`}</li>`).join('')}</ol>`;
const hero = ({ eyebrow, h1, lede, crumb, dark = false }) =>
  `<section class="page-hero${dark ? ' dark on-dark' : ''}"><div class="wrap">${crumb || ''}<p class="eyebrow">${eyebrow}</p><h1>${h1}</h1>${lede ? `<p class="lede">${lede}</p>` : ''}</div></section>`;
const empty = (title, text, small = true) =>
  `<div class="empty${small ? ' small' : ''}">${DOC_ICON}<div><h3>${title}</h3><p>${text}</p></div></div>`;
const cta = (href, label, kind = 'primary', ext = false) =>
  `<a class="btn btn-${kind}" href="${href}"${ext ? ' target="_blank" rel="noopener"' : ''}>${label} ${ARROW}</a>`;
const resList = (items) =>
  `<div class="res">${items.map((r) => `<a href="${esc(r.url)}" target="_blank" rel="noopener"><span><b>${esc(r.title)}</b>${r.description ? `<br><small>${esc(r.description)}</small>` : ''}</span><span class="meta">${esc(r.type || 'Resource')}</span></a>`).join('')}</div>`;
const catCard = (c, p) =>
  `<a class="card" href="${p}learn/${c.slug}.html"><span class="meta">${c.dgca ? 'DGCA subject' : 'Foundations'}</span>${svg(ICONS[c.icon], 'ico', 1.5).replace('class="ico"', 'class="ico" style="width:36px;height:36px;color:var(--navy-800)"')}<h3>${esc(c.name)}</h3><p>${esc(c.short)}</p></a>`;

// ---------- HOME ----------
{
  let main = fs.readFileSync('templates/home-main.html', 'utf8');
  main = main
    .replace(/href="#explore"/g, 'href="learn/index.html"')
    .replace(/href="#community" data-community/g, `href="${site.community}" target="_blank" rel="noopener"`)
    .replace(/<p class="note" id="community-note"[^>]*>.*?<\/p>/s, '')
    .replace('<div class="cats rv" id="cats"></div>',
      `<div class="cats rv">${cats.map((c, k) => `<a class="cat" href="learn/${c.slug}.html" aria-label="${esc(c.name)}"><span class="no">0${k + 1}</span>${svg(ICONS[c.icon], 'ico')}<h3>${esc(c.name)}</h3><p>${esc(c.short)}</p><span class="go">Explore ${ARROW}</span></a>`).join('')}</div>`)
    .replace('<div class="topics">', `<div class="topics">`);
  // Latest content: real cards if any articles are published, otherwise the honest empty state
  if (articles.length) {
    const cards = articles.slice(0, 3).map((a) => `<a class="card" href="${esc(a.url || '#')}"><span class="meta">${esc(a.category || 'Article')}</span><h3>${esc(a.title)}</h3><p>${esc(a.excerpt || '')}</p></a>`).join('');
    main = main.replace(/<div class="empty rv" id="articles">[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/, `<div class="cards gap rv">${cards}</div>`);
  }
  page({
    file: 'index.html', current: 'home', title: site.name,
    desc: 'The Flight Deck is an aviation education and community platform for aspiring pilots, student pilots and aviation enthusiasts. Fly. Learn. Grow.',
    body: main,
    jsonld: jsonForScript({ '@context': 'https://schema.org', '@type': 'Organization', name: site.name, url: site.url, logo: `${site.url}/assets/logo.png`, slogan: site.tagline, sameAs: [site.instagram] }),
  });
}

// ---------- LEARN HUB ----------
{
  const index = [];
  cats.forEach((c) => {
    c.topics.forEach((t) => index.push({ type: 'Topic', title: t, sub: c.name, cat: c.slug, url: `${c.slug}.html` }));
    c.terms.forEach((t) => index.push({ type: 'Term', title: t.t, sub: `${t.d}`, cat: c.slug, url: `${c.slug}.html#terms` }));
  });
  articles.forEach((a) => index.push({ type: 'Article', title: a.title, sub: a.excerpt || '', cat: a.categorySlug || '', url: a.url || '#' }));
  const body = `${hero({ eyebrow: 'Aviation knowledge hub', h1: 'Learn aviation, subject by subject.', lede: 'Six subjects, each with its own page for articles, study notes, terminology and resources. Search the hub or filter by subject.', crumb: crumbs([['Home', '../index.html'], ['Learn', '']]) })}
<section class="block"><div class="wrap">
  <div class="tools">
    <div class="search"><label class="sr" for="q">Search topics, terms and articles</label>${svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>')}<input id="q" type="search" placeholder="Search topics, terms and articles" autocomplete="off"></div>
    <div class="chips" role="group" aria-label="Filter by subject"><button class="chip" data-cat="" aria-pressed="true">All</button>${cats.map((c) => `<button class="chip" data-cat="${c.slug}" aria-pressed="false">${esc(c.name)}</button>`).join('')}</div>
  </div>
  <div id="results" class="results hidden" aria-live="polite"></div>
  <div class="cards" id="catgrid">${cats.map((c) => `<span data-slug="${c.slug}" style="display:contents">${catCard(c, '../')}</span>`).join('')}</div>
</div></section>
<section class="block alt"><div class="wrap">
  <p class="eyebrow">Latest articles</p><h2>From the deck</h2>
  ${articles.length ? `<div class="cards gap">${articles.map((a) => `<a class="card" href="${esc(a.url || '#')}"><span class="meta">${esc(a.category || 'Article')}</span><h3>${esc(a.title)}</h3><p>${esc(a.excerpt || '')}</p></a>`).join('')}</div>` : empty('No articles published yet', 'New explainers, study notes and guides will appear here as soon as they are published.', false)}
</div></section>`;
  const script = `<script>
(function(){
  var INDEX=${jsonForScript(index)}, CATS=${jsonForScript(cats.map((c) => ({ slug: c.slug, name: c.name, short: c.short })))};
  var q=document.getElementById('q'), res=document.getElementById('results'), grid=document.getElementById('catgrid');
  var chips=document.querySelectorAll('.chip'), cat='';
  function render(){
    var term=q.value.trim().toLowerCase();
    grid.querySelectorAll('[data-slug]').forEach(function(el){
      var c=CATS.find(function(x){return x.slug===el.dataset.slug});
      var okCat=!cat||cat===c.slug;
      var okQ=!term||(c.name+' '+c.short).toLowerCase().indexOf(term)>-1;
      el.style.display=(okCat&&okQ)?'contents':'none';
    });
    if(!term){res.classList.add('hidden');res.textContent='';return;}
    var hits=INDEX.filter(function(i){return (!cat||i.cat===cat)&&(i.title+' '+i.sub).toLowerCase().indexOf(term)>-1});
    res.classList.remove('hidden');res.textContent='';
    if(!hits.length){var p=document.createElement('p');p.style.padding='16px 0';p.textContent='No matches. Try a different word or clear the subject filter.';res.appendChild(p);return;}
    hits.slice(0,40).forEach(function(h){
      var a=document.createElement('a');a.href=h.url;
      var t=document.createElement('span');t.className='tag';t.textContent=h.type;
      var d=document.createElement('span');var b=document.createElement('b');b.textContent=h.title;
      var s=document.createElement('small');s.textContent=h.sub;d.appendChild(b);d.appendChild(s);
      a.appendChild(t);a.appendChild(d);res.appendChild(a);
    });
  }
  q.addEventListener('input',render);
  chips.forEach(function(c){c.addEventListener('click',function(){
    cat=c.dataset.cat;chips.forEach(function(x){x.setAttribute('aria-pressed',String(x===c))});render();
  })});
})();
</script>`;
  page({ file: 'learn/index.html', current: 'learn', title: 'Learn: Aviation Knowledge Hub', desc: 'Aviation learning hub: Air Navigation, Meteorology, Air Regulations, Technical General, Radio Telephony and Aviation Fundamentals.', body, script });
}

// ---------- CATEGORY PAGES (Learn) ----------
for (const c of cats) {
  const mine = articles.filter((a) => a.categorySlug === c.slug);
  const pdfs = resources.filter((r) => r.subject === c.slug && /pdf/i.test(r.type || ''));
  const related = cats.filter((x) => x.slug !== c.slug).slice(0, 3);
  const body = `${hero({ eyebrow: c.dgca ? 'Learn · DGCA subject' : 'Learn · Foundations', h1: esc(c.name), lede: esc(c.short), crumb: crumbs([['Home', '../index.html'], ['Learn', 'index.html'], [esc(c.name), '']]) })}
<section class="block"><div class="wrap layout">
  <nav class="toc" aria-label="On this page"><p>On this page</p><a href="#overview">Overview</a><a href="#articles">Articles</a><a href="#notes">Study notes</a><a href="#pdfs">PDFs</a><a href="#terms">Key terms</a><a href="#practice">Practice</a><a href="#related">Related</a></nav>
  <div class="content">
    <section id="overview"><h2>Overview</h2><div class="prose"><p>${esc(c.intro)}</p></div>
      <h2 style="margin-top:36px">Topic outline</h2><ol class="outline">${c.topics.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
      ${c.dgca ? `<p style="margin-top:28px">${cta(`../dgca/${c.slug}.html`, 'DGCA preparation for this subject', 'ghost')}</p>` : ''}</section>
    <section id="articles"><h2>Articles</h2>${mine.length ? `<div class="cards gap">${mine.map((a) => `<a class="card" href="${esc(a.url || '#')}"><span class="meta">${esc(a.category || '')}</span><h3>${esc(a.title)}</h3><p>${esc(a.excerpt || '')}</p></a>`).join('')}</div>` : empty('No articles yet', `Articles on ${esc(c.name)} have not been published yet.`)}</section>
    <section id="notes"><h2>Study notes</h2>${empty('No study notes yet', 'Notes, diagrams and worked explanations will be added here once published.')}</section>
    <section id="pdfs"><h2>Downloadable PDFs</h2>${pdfs.length ? resList(pdfs) : empty('No PDFs yet', 'Downloadable study material will be listed here once uploaded.')}</section>
    <section id="terms"><h2>Key terms</h2><dl class="terms">${c.terms.map((t) => `<div><dt>${esc(t.t)}</dt><dd>${esc(t.d)}</dd></div>`).join('')}</dl></section>
    <section id="practice"><h2>Practice questions</h2><p class="callout">Practice questions are available to students who hold an access code from The Flight Deck. <a href="../practice.html"><b>Go to the practice area</b></a>.</p></section>
    <section id="related"><h2>Related subjects</h2><div class="cards">${related.map((r) => catCard(r, '../')).join('')}</div></section>
  </div>
</div></section>`;
  page({ file: `learn/${c.slug}.html`, current: 'learn', title: `${c.name}: Learn`, desc: `${c.short} Topic outline and key terms for ${c.name} on The Flight Deck.`, body });
}

// ---------- DGCA ----------
const TIPS = [
  ['Start from the syllabus', 'Use the official DGCA syllabus as your checklist, and tick topics off as you understand them.'],
  ['Understand before memorising', 'Concepts stick better when you know why they work. Memorise only what truly has to be memorised.'],
  ['Practise questions often', 'Working through questions shows where your knowledge is thin. Review every mistake.'],
  ['Keep a short notebook', 'Write down formulae, limits, definitions and phraseology you keep forgetting, and revisit it often.'],
  ['Mix subjects each week', 'Rotating subjects helps you remember, and stops one subject from being left to the end.'],
  ['Learn with others', 'Explaining a topic to someone else is one of the quickest ways to find gaps in your own understanding.'],
];
const FAQ = [
  ['What is the DGCA section for?', 'It is for aspiring Indian commercial pilots. It organises learning material for the ground subjects by topic, so you can study them in a structured way.'],
  ['Is The Flight Deck a flight school?', 'No. The Flight Deck is an aviation learning and community platform. We do not provide flight training, and we are not an airline or a booking agency.'],
  ['Is this official DGCA material?', 'No. The Flight Deck is independent. Always confirm the current syllabus, exam rules and procedures on the official DGCA website (dgca.gov.in) before relying on anything here.'],
  ['Which subjects are covered?', dgcaCats.map((c) => c.name).join(', ') + '.'],
  ['Are mock exams or question banks available?', 'A practice area with quizzes exists for students who have an access code from The Flight Deck. Content in it is added over time. Public mock exams, progress tracking and student accounts are not available.'],
  ['How do I get an access code?', 'Access codes are issued by The Flight Deck. Send us a message from the contact page.'],
];
{
  const body = `${hero({ eyebrow: 'DGCA preparation', h1: 'Prepare for the DGCA ground subjects.', lede: 'Subject-wise learning pages, study resources and preparation guidance for aspiring Indian commercial pilots.', crumb: crumbs([['Home', '../index.html'], ['DGCA Preparation', '']]), dark: true })}
<section class="block"><div class="wrap two">
  <div><p class="eyebrow">Overview</p><h2>How to use this section</h2><div class="prose"><p>Becoming a commercial pilot in India involves written examinations in several ground subjects alongside flying training. This section gives each subject its own page with a topic outline, key terms and a place for study resources.</p><p>The Flight Deck is an independent learning platform. Check the current syllabus and exam procedures with the DGCA before you plan your study.</p></div></div>
  <div class="callout warn"><b>Verify with official sources.</b> Exam rules, syllabus and pass criteria can change. Treat this site as a study aid, not a replacement for DGCA publications.</div>
</div></section>
<section class="block alt"><div class="wrap"><p class="eyebrow">Subjects</p><h2>Subject-wise preparation</h2><div class="cards">${dgcaCats.map((c) => `<a class="card" href="${c.slug}.html"><span class="meta">DGCA subject</span><h3>${esc(c.name)}</h3><p>${esc(c.short)}</p></a>`).join('')}</div></div></section>
<section class="block"><div class="wrap"><p class="eyebrow">Study resources</p><h2>Resources</h2>${resources.length ? resList(resources) : empty('No resources added yet', 'Study resources for each subject will be listed here, and on each subject page, once they are added.', false)}</div></section>
<section class="block alt"><div class="wrap"><p class="eyebrow">Preparation strategies</p><h2>Study approach that works</h2><div class="cards gap">${TIPS.map(([t, d]) => `<div class="card"><h3>${t}</h3><p>${d}</p></div>`).join('')}</div></div></section>
<section class="block"><div class="wrap two"><div><p class="eyebrow">Practice</p><h2>Access-code practice area</h2><div class="prose"><p>Students with an access code can attempt quizzes and question sets. The code is checked on the server and answers are never sent to your browser before you submit.</p></div><p style="margin-top:24px">${cta('../practice.html', 'Open practice area', 'primary')}</p></div>
<div><p class="eyebrow">Not available yet</p><h2>Planned</h2><ul class="list"><li>Public mock examinations</li><li>Student accounts</li><li>Progress tracking and study dashboards</li></ul></div></div></section>
<section class="block alt"><div class="wrap"><p class="eyebrow">FAQ</p><h2>Frequently asked questions</h2>${FAQ.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div></section>`;
  page({ file: 'dgca/index.html', current: 'dgca', title: 'DGCA Preparation', desc: 'DGCA ground-subject preparation for aspiring Indian commercial pilots: subject pages, study resources, strategies and FAQs.', body,
    jsonld: jsonForScript({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }) });
}
for (const c of dgcaCats) {
  const rs = resources.filter((r) => r.subject === c.slug);
  const others = dgcaCats.filter((x) => x.slug !== c.slug);
  const body = `${hero({ eyebrow: 'DGCA preparation · Subject', h1: esc(c.name), lede: esc(c.short), crumb: crumbs([['Home', '../index.html'], ['DGCA Preparation', 'index.html'], [esc(c.name), '']]) })}
<section class="block"><div class="wrap layout">
  <nav class="toc" aria-label="On this page"><p>On this page</p><a href="#overview">Overview</a><a href="#syllabus">Topic outline</a><a href="#resources">Resources</a><a href="#approach">Study approach</a><a href="#practice">Practice</a><a href="#more">Other subjects</a></nav>
  <div class="content">
    <section id="overview"><h2>Overview</h2><div class="prose"><p>${esc(c.intro)}</p></div><p class="callout" style="margin-top:20px">Confirm the current official syllabus for this subject on the DGCA website.</p></section>
    <section id="syllabus"><h2>Topic outline</h2><ol class="outline">${c.topics.map((t) => `<li>${esc(t)}</li>`).join('')}</ol><p style="margin-top:24px">${cta(`../learn/${c.slug}.html`, 'Open the learning page', 'ghost')}</p></section>
    <section id="resources"><h2>Study resources</h2>${rs.length ? resList(rs) : empty('No resources added yet', `Resources for ${esc(c.name)} will be listed here once they are added.`)}</section>
    <section id="approach"><h2>Study approach</h2><ul class="list">${TIPS.slice(0, 4).map(([t, d]) => `<li><span><b>${t}.</b> ${d}</span></li>`).join('')}</ul></section>
    <section id="practice"><h2>Practice</h2><p class="callout">Quizzes for this subject are available to students with an access code. <a href="../practice.html"><b>Go to the practice area</b></a>.</p></section>
    <section id="more"><h2>Other subjects</h2><div class="cards">${others.map((o) => `<a class="card" href="${o.slug}.html"><span class="meta">DGCA subject</span><h3>${esc(o.name)}</h3><p>${esc(o.short)}</p></a>`).join('')}</div></section>
  </div>
</div></section>`;
  page({ file: `dgca/${c.slug}.html`, current: 'dgca', title: `${c.name}: DGCA Preparation`, desc: `DGCA ${c.name} preparation: topic outline, study resources and study approach.`, body });
}

// ---------- CAREERS ----------
page({
  file: 'careers.html', current: 'careers', title: 'Aviation Careers', desc: 'Plain-language guides to aviation careers: commercial and airline pilots, instructors, cadet programmes, licensing, training pathways and international opportunities.',
  body: `${hero({ eyebrow: 'Aviation careers', h1: 'Understand the pathways before you choose one.', lede: 'Clear, informative overviews of pilot careers and how people reach them.', crumb: crumbs([['Home', 'index.html'], ['Aviation Careers', '']]) })}
<section class="block"><div class="wrap">
  <p class="callout warn" style="margin-bottom:32px"><b>No promises.</b> The Flight Deck does not offer jobs, admissions or placements, and nothing here guarantees employment. Requirements change, so always confirm with the regulator, airline or training provider.</p>
  ${careers.map((c) => `<article class="career" id="${c.id}"><h2>${esc(c.title)}</h2><div><div class="prose"><p>${esc(c.summary)}</p></div><ul class="list" style="margin-top:18px;max-width:68ch">${c.points.map((p) => `<li><span>${esc(p)}</span></li>`).join('')}</ul></div></article>`).join('')}
</div></section>
<section class="block alt"><div class="wrap"><p class="eyebrow">Articles and resources</p><h2>Career guidance</h2>${empty('Nothing published yet', 'Career articles and useful resources will be listed here as they are published.', false)}</div></section>`,
});

// ---------- COMMUNITY ----------
const PURPOSES = [['Knowledge sharing', 'Ask questions and share what you have learned.'], ['Aviation discussions', 'Talk about aircraft, operations, news and the industry.'], ['Student connections', 'Meet others preparing for the same exams.'], ['Learning together', 'Study in company, and keep each other going.'], ['Sharing experiences', 'Hear how others approached training and careers.'], ['Growing networks', 'Build connections across the aviation community.']];
page({
  file: 'community.html', current: 'community', title: 'Aviation Community', desc: 'Join The Flight Deck community: aspiring pilots, student pilots and aviation enthusiasts learning and sharing together.',
  body: `${hero({ eyebrow: 'Community', h1: 'Aviation brings us together.', lede: "Whether you're taking your first steps towards becoming a pilot or already living your aviation journey, there's always something new to learn and someone new to connect with.", crumb: crumbs([['Home', 'index.html'], ['Community', '']]), dark: true })}
<section class="block"><div class="wrap"><p class="eyebrow">What the community is for</p><h2>Learn, share, connect</h2><div class="cards">${PURPOSES.map(([t, d]) => `<div class="card"><h3>${t}</h3><p>${d}</p></div>`).join('')}</div></div></section>
<section class="block alt"><div class="wrap two"><div><p class="eyebrow">Join us</p><h2>Find us where we are</h2><div class="prose"><p>Our WhatsApp community is the main place to meet other members. Instagram is where we share updates.</p></div></div>
<div class="side-links"><a href="${site.community}" target="_blank" rel="noopener"><span>Join The Flight Deck Community (WhatsApp)</span>${ARROW}</a><a href="${site.instagram}" target="_blank" rel="noopener"><span>Instagram ${site.instagramHandle}</span>${ARROW}</a><a href="contact.html"><span>Contact us</span>${ARROW}</a></div></div></section>
<section class="block"><div class="wrap"><p class="eyebrow">Community principles</p><h2>Keeping it welcoming</h2><ul class="list" style="max-width:68ch"><li><span>Be respectful and kind. Everyone is at a different stage.</span></li><li><span>Share knowledge generously, and say so when you are unsure.</span></li><li><span>Keep to aviation. No spam, and no false promises about jobs or admissions.</span></li><li><span>For official rules and exam information, rely on the DGCA and other official sources.</span></li></ul></div></section>`,
});

// ---------- ABOUT ----------
page({
  file: 'about.html', current: 'about', title: 'About', desc: 'The Flight Deck was created to make aviation knowledge more accessible and bring together people who share a passion for flight.',
  body: `${hero({ eyebrow: 'About The Flight Deck', h1: 'Built for the love of aviation.', lede: 'The Flight Deck was created with a simple vision: to make aviation knowledge more accessible and bring together people who share a passion for flight.', crumb: crumbs([['Home', 'index.html'], ['About', '']]) })}
<section class="block"><div class="wrap two"><div class="prose"><p>From aspiring pilots preparing for their first examinations to aviation enthusiasts eager to understand more about the industry, The Flight Deck aims to be a space to learn, share and grow.</p></div><div class="callout">The Flight Deck is an aviation education and community platform. It is not an airline, a flight booking agency or a flight training academy.</div></div></section>
<section class="block alt"><div class="wrap"><div class="cards gap">
<div class="card"><span class="meta">Our vision</span><h3>Connect people through aviation</h3><p>To connect aspiring pilots, student pilots, licensed pilots and aviation enthusiasts through accessible aviation education and community-driven learning.</p></div>
<div class="card"><span class="meta">Our mission</span><h3>Make knowledge accessible</h3><p>To make aviation knowledge more accessible and bring together people who share a passion for flight.</p></div>
<div class="card"><span class="meta">What we do</span><h3>Learn, prepare, guide</h3><p>Aviation learning content, DGCA exam preparation resources and pilot career guidance, organised in one place.</p></div>
<div class="card"><span class="meta">Our community</span><h3>Grow together</h3><p>A community for people at every stage of their aviation journey to ask, share and learn.</p></div>
</div></div></section>
<section class="block"><div class="wrap"><p>${cta('community.html', 'Join the community')}</p></div></section>`,
});

// ---------- CONTACT ----------
page({
  file: 'contact.html', current: 'contact', title: 'Contact', desc: 'Contact The Flight Deck with questions, feedback or practice access requests.',
  body: `${hero({ eyebrow: 'Contact', h1: 'Get in touch.', lede: 'Questions, feedback, or a request for a practice access code? Send us a message.', crumb: crumbs([['Home', 'index.html'], ['Contact', '']]) })}
<section class="block"><div class="wrap two">
<div><form class="form" id="cf" novalidate>
  <div class="field"><label for="name">Name</label><input id="name" name="name" autocomplete="name" required><span class="err" id="e-name"></span></div>
  <div class="field"><label for="email">Email address</label><input id="email" name="email" type="email" autocomplete="email" required><span class="err" id="e-email"></span></div>
  <div class="field"><label for="subject">Subject</label><input id="subject" name="subject" required><span class="err" id="e-subject"></span></div>
  <div class="field"><label for="message">Message</label><textarea id="message" name="message" required></textarea><span class="err" id="e-message"></span></div>
  <div class="hp" aria-hidden="true"><label>Leave empty <input name="website" tabindex="-1" autocomplete="off"></label></div>
  <div><button class="btn btn-primary" type="submit" id="send">Send message ${ARROW}</button></div>
  <div id="status" role="status" aria-live="polite"></div>
</form></div>
<div><p class="eyebrow">Other ways to reach us</p><div class="side-links" style="margin-top:18px"><a href="mailto:${site.email}"><span>${site.email}</span>${ARROW}</a><a href="${site.instagram}" target="_blank" rel="noopener"><span>Instagram ${site.instagramHandle}</span>${ARROW}</a><a href="${site.community}" target="_blank" rel="noopener"><span>WhatsApp community</span>${ARROW}</a></div></div>
</div></section>`,
  script: `<script>
(function(){
  var EMAIL=${JSON.stringify(site.email)}, form=document.getElementById('cf'), st=document.getElementById('status'), btn=document.getElementById('send');
  var rules={name:function(v){return v.trim().length>=2||'Please enter your name.'},
    email:function(v){return /^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(v.trim())||'Please enter a valid email address.'},
    subject:function(v){return v.trim().length>=3||'Please enter a subject.'},
    message:function(v){return v.trim().length>=10||'Please write at least 10 characters.'}};
  function check(){var ok=true;Object.keys(rules).forEach(function(k){
    var f=form.elements[k],r=rules[k](f.value),e=document.getElementById('e-'+k);
    if(r===true){e.textContent='';f.removeAttribute('aria-invalid');}else{e.textContent=r;f.setAttribute('aria-invalid','true');if(ok)f.focus();ok=false;}});return ok;}
  function show(cls,html){st.innerHTML='';var d=document.createElement('div');d.className='status '+cls;d.innerHTML=html;st.appendChild(d);}
  form.addEventListener('submit',function(ev){
    ev.preventDefault();st.innerHTML='';if(!check())return;
    var data={};['name','email','subject','message','website'].forEach(function(k){data[k]=form.elements[k].value});
    btn.disabled=true;
    fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
      .then(function(r){return r.json().catch(function(){return{}}).then(function(j){return{ok:r.ok,j:j}})})
      .then(function(x){
        if(x.ok&&x.j.ok){show('ok','Thank you. Your message has been sent.');form.reset();}
        else if(x.j&&x.j.error==='invalid'){show('bad','Some details look wrong. Please check the form and try again.');}
        else throw new Error('unavailable');})
      .catch(function(){
        var m='mailto:'+EMAIL+'?subject='+encodeURIComponent(form.elements.subject.value)+'&body='+encodeURIComponent(form.elements.message.value);
        show('bad','Your message was <b>not</b> sent. The contact form is not connected to email delivery yet. Please email us directly at <a href="'+m+'">'+EMAIL+'</a>.');})
      .then(function(){btn.disabled=false});
  });
})();
</script>`,
});

// ---------- PRACTICE (access-code gated) ----------
page({
  file: 'practice.html', current: 'dgca', title: 'Practice Area (Access Code)', desc: 'Question sets and quizzes for students who hold a Flight Deck access code.', noindex: true,
  body: `${hero({ eyebrow: 'DGCA preparation · Practice', h1: 'Practice area.', lede: 'Question sets and quizzes for students who hold an access code from The Flight Deck.', crumb: crumbs([['Home', 'index.html'], ['DGCA Preparation', 'dgca/index.html'], ['Practice', '']]) })}
<section class="block"><div class="wrap">
  <div id="gate"><form class="form" id="unlock" novalidate>
    <div class="field"><label for="code">Access code</label><input id="code" autocomplete="off" autocapitalize="characters" spellcheck="false" required><span class="err" id="e-code"></span></div>
    <div><button class="btn btn-primary" type="submit" id="ubtn">Unlock ${ARROW}</button></div>
    <p class="callout">Do not have a code? Codes are issued by The Flight Deck. <a href="contact.html"><b>Contact us</b></a>.</p>
  </form></div>
  <div id="msg" role="status" aria-live="polite" style="margin-top:20px"></div>
  <div id="list" class="hidden"></div>
  <div id="quiz" class="hidden"></div>
</div></section>`,
  script: `<script>
(function(){
  var token=null, current=null;
  var $=function(id){return document.getElementById(id)};
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e}
  function msg(cls,text){var m=$('msg');m.textContent='';if(!text)return;m.appendChild(el('div','status '+cls,text))}
  function api(path,body){
    return fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
      .then(function(r){return r.json().catch(function(){return{}}).then(function(j){return{status:r.status,j:j}})});
  }
  function unavailable(){msg('bad','The practice area is not connected yet, so it cannot be used right now. Please check back later.')}
  function back(){token=null;$('gate').classList.remove('hidden');$('list').classList.add('hidden');$('quiz').classList.add('hidden');$('code').value=''}
  function expired(){msg('bad','Your session has ended. Please enter your code again.');back()}

  $('unlock').addEventListener('submit',function(e){
    e.preventDefault();msg('',''); var code=$('code').value.trim();
    if(code.length<4){$('e-code').textContent='Please enter your access code.';return}
    $('e-code').textContent='';$('ubtn').disabled=true;
    api('quiz-unlock',{code:code}).then(function(x){
      if(x.status===200&&x.j.token){token=x.j.token;showList(x.j.quizzes||[])}
      else if(x.status===401||x.status===429){msg('bad',x.status===429?'Too many attempts. Please wait a few minutes and try again.':'That code is not valid, or it has expired.')}
      else unavailable();
    }).catch(unavailable).then(function(){$('ubtn').disabled=false});
  });

  function showList(qs){
    msg('','');$('gate').classList.add('hidden');var l=$('list');l.textContent='';l.classList.remove('hidden');$('quiz').classList.add('hidden');
    l.appendChild(el('h2','','Available quizzes'));
    if(!qs.length){l.appendChild(el('p','','No quizzes have been published for your code yet.'));return}
    var g=el('div','cards gap');
    qs.forEach(function(q){
      var c=el('div','card');c.appendChild(el('span','meta',q.subject||'Quiz'));c.appendChild(el('h3','',q.title));
      c.appendChild(el('p','',q.count+' question'+(q.count===1?'':'s')));
      var b=el('button','btn btn-primary','Start');b.type='button';b.addEventListener('click',function(){start(q)});c.appendChild(b);g.appendChild(c);
    });l.appendChild(g);
  }

  function start(q){
    msg('','');api('quiz-start',{token:token,quizId:q.id}).then(function(x){
      if(x.status===401)return expired();
      if(x.status!==200)return msg('bad','Could not load this quiz. Please try again.');
      current={quiz:q,questions:x.j.questions};renderQuiz();
    }).catch(unavailable);
  }

  function renderQuiz(){
    $('list').classList.add('hidden');var root=$('quiz');root.textContent='';root.classList.remove('hidden');
    root.appendChild(el('h2','',current.quiz.title));
    var f=el('form');f.noValidate=true;
    current.questions.forEach(function(q,i){
      var fs=el('fieldset','quiz-q');fs.appendChild(el('legend','',(i+1)+'. '+q.prompt));
      q.options.forEach(function(o,k){
        var lab=el('label','opt');var r=document.createElement('input');r.type='radio';r.name='q'+i;r.value=k;
        lab.appendChild(r);lab.appendChild(el('span','',o));fs.appendChild(lab);
      });f.appendChild(fs);
    });
    var sb=el('button','btn btn-primary','Submit answers');sb.type='submit';f.appendChild(sb);root.appendChild(f);
    f.addEventListener('submit',function(e){
      e.preventDefault();var answers={},missing=0;
      current.questions.forEach(function(q,i){var c=f.querySelector('input[name=q'+i+']:checked');if(c)answers[q.id]=Number(c.value);else missing++});
      if(missing&&!confirm(missing+' question(s) unanswered. Submit anyway?'))return;
      sb.disabled=true;
      api('quiz-submit',{token:token,quizId:current.quiz.id,answers:answers}).then(function(x){
        if(x.status===401)return expired();
        if(x.status!==200){sb.disabled=false;return msg('bad','Could not submit. Please try again.')}
        showResult(f,x.j,answers);
      }).catch(function(){sb.disabled=false;unavailable()});
    });
  }

  function showResult(f,r,answers){
    var root=$('quiz');root.textContent='';root.appendChild(el('h2','',current.quiz.title));
    root.appendChild(el('p','score',r.score+' / '+r.total));
    var byId={};r.results.forEach(function(x){byId[x.id]=x});
    current.questions.forEach(function(q,i){
      var res=byId[q.id]||{},fs=el('fieldset','quiz-q');fs.appendChild(el('legend','',(i+1)+'. '+q.prompt));
      q.options.forEach(function(o,k){
        var cl='opt';if(k===res.correctIndex)cl+=' right';else if(answers[q.id]===k)cl+=' wrong';
        var lab=el('div',cl);lab.appendChild(el('span','',o));fs.appendChild(lab);
      });
      if(res.explanation)fs.appendChild(el('p','callout',res.explanation));
      root.appendChild(fs);
    });
    var again=el('button','btn btn-ghost','Back to quizzes');again.type='button';again.addEventListener('click',function(){root.classList.add('hidden');$('list').classList.remove('hidden')});
    root.appendChild(again);
  }
})();
</script>`,
});

// ---------- LEGAL ----------
const legalNote = '<p class="callout warn"><b>Draft.</b> This page is a plain-language draft written for The Flight Deck. Have it reviewed by a qualified professional before relying on it.</p>';
page({
  file: 'privacy.html', title: 'Privacy Policy', desc: 'How The Flight Deck handles personal information.',
  body: `${hero({ eyebrow: 'Legal', h1: 'Privacy Policy.', crumb: crumbs([['Home', 'index.html'], ['Privacy Policy', '']]) })}
<section class="block"><div class="wrap"><div class="prose">${legalNote}
<h2 style="margin-top:32px">What we collect</h2><p>If you use the contact form, we receive your name, email address, subject and message. If you use the practice area, we receive the access code you enter so we can check it.</p>
<h2 style="margin-top:32px">How we use it</h2><p>We use contact details only to reply to you. We use access codes only to decide whether you can open practice material. We do not sell personal information.</p>
<h2 style="margin-top:32px">Services we rely on</h2><p>The site is hosted by a hosting provider that keeps standard server logs. Fonts are loaded from Google Fonts. Content is managed in Sanity. Contact messages may be delivered through an email service. Links to WhatsApp and Instagram lead to third parties with their own policies.</p>
<h2 style="margin-top:32px">Your choices</h2><p>To ask what we hold about you or to have it deleted, email <a href="mailto:${site.email}">${site.email}</a>.</p></div></div></section>`,
});
page({
  file: 'terms.html', title: 'Terms and Conditions', desc: 'Terms for using The Flight Deck website.',
  body: `${hero({ eyebrow: 'Legal', h1: 'Terms and Conditions.', crumb: crumbs([['Home', 'index.html'], ['Terms and Conditions', '']]) })}
<section class="block"><div class="wrap"><div class="prose">${legalNote}
<h2 style="margin-top:32px">Educational use only</h2><p>Content on The Flight Deck is for general learning. It is not official DGCA material and must not be used for flight planning, navigation or operations. Always rely on official publications.</p>
<h2 style="margin-top:32px">No guarantees</h2><p>We do not guarantee exam results, admissions, jobs or placements.</p>
<h2 style="margin-top:32px">Access codes</h2><p>Access codes are personal. Do not share them or publish them. We may disable a code at any time.</p>
<h2 style="margin-top:32px">Content</h2><p>Unless stated otherwise, the content and design of this site belong to The Flight Deck. Please do not copy or redistribute it without permission.</p>
<h2 style="margin-top:32px">External links</h2><p>We are not responsible for the content of other websites we link to.</p>
<h2 style="margin-top:32px">Contact</h2><p>Questions about these terms: <a href="mailto:${site.email}">${site.email}</a>.</p></div></div></section>`,
});

// ---------- 404 ----------
{
  page({ file: '404.html', title: 'Page not found', desc: 'This page could not be found.', noindex: true,
    body: `<section class="page-hero"><div class="wrap"><p class="eyebrow">Error 404</p><h1>Off the chart.</h1><p class="lede">We could not find that page.</p><p style="margin-top:28px">${cta('/index.html', 'Back to the homepage')}</p></div></section>` });
}

// ---------- assets, sitemap, robots ----------
fs.mkdirSync(`${DIST}/assets`, { recursive: true });
fs.copyFileSync('assets/logo.png', `${DIST}/assets/logo.png`);
fs.copyFileSync('assets/favicon.png', `${DIST}/assets/favicon.png`);
fs.copyFileSync('scripts/site.js', `${DIST}/assets/site.js`);
fs.writeFileSync(`${DIST}/assets/site.css`, fs.readFileSync('styles/site.css', 'utf8') + '\n' + fs.readFileSync('styles/pages.css', 'utf8'));
const skip = new Set(['404.html', 'practice.html']);
fs.writeFileSync(`${DIST}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.filter((f) => !skip.has(f)).map((f) => `  <url><loc>${site.url}${clean(f) === '/' ? '/' : clean(f)}</loc></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(`${DIST}/robots.txt`, `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${site.url}/sitemap.xml\n`);
console.log(`Built ${pages.length} pages into ./${DIST}`);
