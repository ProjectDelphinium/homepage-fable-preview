// Builds the redesign as a Zoho cutover pack, starting from the LIVE pack at commit 99ee710 (the pre-redesign live pack)
// (zoho-sites/dist/*), so every live-only patch (Klenty, visit-source tracking, SalesIQ
// control, support tweaks) is kept. It also writes local previews of the same pack.
//
//   node design-loop/2026-12-02-cutover/build-pack.cjs
//
// Output
//   design-loop/2026-12-02-cutover/pack/            what Web Design pastes and uploads
//     header.html, footer.html, custom.css           the three site-wide boxes
//     dl28-site-v6.js                                hosted script (upload to Zoho Files)
//     assets/dl28-hero-*.{jpg,webp}                  hosted images (upload to Zoho Files)
//     REPORT.txt                                     sizes against the Zoho caps
//   design-loop/2026-12-02-hero-image/index.html     preview: selectors + hero image
//   design-loop/2026-12-02-product-selector/index.html  preview: selectors only
// Previews: index.html is "/", index.html?highered is "/highered", index.html?page=contact-us etc..
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../..'), HERE = __dirname, PACK = path.join(HERE, 'pack');
const CAP = 44900, JS_NAME = 'dl28-site-v6.js';
const git = f => execFileSync('git', ['show', '99ee710:' + f], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
const LIVE = {
  header: git('zoho-sites/dist/homepage-sites-v5.zoho-header.html'),
  footer: git('zoho-sites/dist/homepage-sites-v5.zoho-footer.html'),
  css: git('zoho-sites/dist/homepage-sites-v5.zoho-custom.css'),
  manifest: JSON.parse(git('zoho-sites/dist/asset-manifest.json')),
};

function must(s, a, what) { if (!s.includes(a)) throw new Error('not found: ' + (what || a.slice(0, 70))); return s; }
function swap(s, a, b, what) { must(s, a, what); return s.replace(a, b); }

// ---------------------------------------------------------------- selector panels
const groups = [
  { key: 'products', label: 'Delphinium products', before: '<section class="dl-section dl-logos-section"', tabs: [
    { k: 'ct', id: 'product', label: 'Control Tower', bg: '#e3f3fb', sec: ['<section class="dl-section dl-products dl-products--ct" id="product"'] },
    { k: 'cb', id: 'community', label: 'Community Builder', bg: '#fbe7f2', sec: ['<section class="dl-section dl-products" id="community"'] },
    { k: 'eb', id: 'eb-panel', label: 'Engagement Builder', bg: '#e3f4ea', sec: ['<section class="dl-section dl-mk" id="makeover"', '<section class="dl-section dl-products dl-products--eb" id="engagement"'] },
  ] },
  { key: 'story', label: 'Delphinium story', before: '<section class="dl-section dl-close"', tabs: [
    { k: 'fs', id: 'videos', label: 'The full story', bg: '#fde6d6', sec: ['<section class="dl-section dl-videos" id="videos"'] },
    { k: 'pr', id: 'proof', label: 'Proof', bg: '#e4e6fa', sec: ['<section class="dl-section dl-proof" id="proof"'] },
    { k: 'ed', id: 'how', label: 'Easy to deploy', bg: '#efe3f8', sec: ['<section class="dl-section dl-how"'] },
  ] },
  { key: 'hidden', label: 'The problem', before: '<div class="dl-ps" id="products"', tabs: [
    { k: 'hc', id: 'costs', label: 'Hidden costs', bg: '#fcf0c4', sec: ['<section class="dl-section dl-case"'] },
    { k: 'hs', id: 'signals', label: 'Hidden signals', bg: '#e7edd9', sec: ['<section class="dl-section dl-teach"'] },
  ] },
];

function cutSection(s, start) {
  const a = s.indexOf(start); if (a < 0) throw new Error('section not found: ' + start);
  const b = s.indexOf('</section>', a); // sections are not nested in this pack
  return [s.slice(0, a) + s.slice(b + 10), s.slice(a, b + 10)];
}

let PANEL_CSS = `
/* Redesign 2026-12: selector panels */
.dl-ps{background:var(--ps-bg);padding-top:clamp(3rem,7vw,5rem);transition:background-color 240ms ease-out}
.dl-ps section{background:transparent!important}
.dl-ps>section,.dl-ps__multi>section:first-child{padding-top:clamp(2rem,4vw,3rem)}
.dl-ps>.dl-ps--in{animation:dlPsIn 320ms cubic-bezier(.22,1,.36,1) both}
@keyframes dlPsIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
.dl-ps__bar{display:flex;justify-content:center;position:sticky;top:calc(var(--dl-nav-h) + .75rem);z-index:50;pointer-events:none}
.dl-ps__tabs{pointer-events:auto;display:inline-flex;gap:4px;padding:5px;background:#fff;border-radius:999px;box-shadow:0 0 0 1.5px rgba(43,47,126,.38),0 0 0 5px rgba(255,255,255,.55),0 12px 30px -6px rgba(29,33,88,.42)}
.dl-ps__tabs button{appearance:none;border:0;background:transparent;font-family:var(--font-display);font-weight:600;font-size:1rem;color:var(--navy);padding:.7rem 1.35rem;border-radius:999px;cursor:pointer;transition:background-color 180ms ease-out,color 180ms ease-out}
.dl-ps__tabs button:hover{color:var(--accent)}
.dl-ps__tabs button[aria-selected="true"]{background:var(--navy);color:#fff}
.dl-ps__tabs button:focus-visible{outline:3px solid var(--cyan);outline-offset:2px}
.dl-ps [role="tabpanel"] .dl-eyebrow{display:none}
/* Eyebrows are hidden in panels, so drop the eyebrow-height offsets that lined things up with the title */
@media (min-width:960px){.dl-ps #product .dl-prod__media,.dl-ps section[aria-labelledby="cb-heading"] .dl-prod__shots{margin-top:0}.dl-ps .dl-proof__record{grid-row:1/-1}}
.dl-ps [role="tabpanel"] .dl-reveal{opacity:1!important;transform:none!important}
@media (max-width:900px){.dl-ps__bar{top:7.5rem}}
@media (max-width:640px){.dl-ps__bar{top:5.25rem}.dl-ps__tabs{display:flex;width:100%}.dl-ps__tabs button{flex:1;padding:.65rem .4rem;font-size:.875rem;line-height:1.2}}
@media (prefers-reduced-motion:reduce){.dl-ps{transition:none}.dl-ps>.dl-ps--in{animation:none}}
.dl-ps #engagement{background:#f3e8d8!important}
html.dl-path-he #t-fs{display:none}
#customers{scroll-margin-top:0}
.dl-logos__head .dl-h2{flex:1 1 18rem;min-width:0}
#logos-heading .dl-h2__plain{display:block;margin-bottom:.22em}
.dl-logos-section{padding-block:clamp(4rem,9vw,7rem)}
.dl-logos__head{margin-bottom:clamp(2.25rem,4.5vw,3.5rem)}
.dl-ps+.dl-close{padding-top:clamp(3.5rem,7vw,5.5rem)}
`;

function applyPanels(h) {
  for (const g of groups) {
    const panels = g.tabs.map((t, i) => {
      const parts = t.sec.map(start => { let x; [h, x] = cutSection(h, start); return x; });
      if (parts.length > 1) return `<div role="tabpanel" ${i ? 'hidden ' : ''}class="dl-ps__multi" id="${t.id}">${parts.join('')}</div>`;
      let x = parts[0];
      if (!/^<section [^>]*\bid="/.test(x)) x = x.replace('<section ', `<section id="${t.id}" `);
      return x.replace('<section ', `<section role="tabpanel" ${i ? 'hidden ' : ''}`);
    });
    const tabs = g.tabs.map((t, i) => `<button type="button" role="tab" id="t-${t.k}" aria-controls="${t.id}" aria-selected="${!i}"${i ? ' tabindex="-1"' : ''}>${t.label}</button>`).join('');
    const block = `<div class="dl-ps" id="${g.key}" data-tab="${g.tabs[0].k}"><div class="dl-wrap dl-ps__bar"><div class="dl-ps__tabs" role="tablist" aria-label="${g.label}">${tabs}</div></div>${panels.join('')}</div>`;
    const at = h.indexOf(g.before); if (at < 0) throw new Error('insert point not found: ' + g.key);
    h = h.slice(0, at) + block + h.slice(at);
    PANEL_CSS += `#${g.key}{--ps-bg:${g.tabs[0].bg}}` + g.tabs.slice(1).map(t => `#${g.key}[data-tab="${t.k}"]{--ps-bg:${t.bg}}`).join('') + '\n';
  }
  // Logos: eyebrow + lede become one two-line heading; the close card loses its eyebrow.
  h = swap(h, `<p class="dl-eyebrow" id="logos-heading">See who's using Delphinium</p>`, '');
  h = swap(h, `<p class="dl-logos__lede">Trusted by schools like yours.</p>`, `<h2 class="dl-h2" id="logos-heading"><span class="dl-h2__plain">See who's using Delphinium.</span> Trusted by <em>schools like yours.</em></h2>`);
  h = swap(h, `<p class="dl-eyebrow dl-close__eyebrow">Your turn</p>`, '');
  return h;
}

// Tab behaviour, sticky-bar release, and menu/hash links that open the right tab.
const PANEL_JS = `/* Redesign 2026-12: selector panels */try{(()=>{const all=[];document.querySelectorAll('.dl-ps').forEach(g=>{const t=[...g.querySelectorAll('[role=tab]')],P=x=>document.getElementById(x.getAttribute('aria-controls'));const pick=(b,f)=>{t.forEach(x=>{const on=x===b;x.setAttribute('aria-selected',on);x.tabIndex=on?0:-1;P(x).hidden=!on});g.dataset.tab=b.id.slice(2);const p=P(b);p.classList.remove('dl-ps--in');void p.offsetWidth;p.classList.add('dl-ps--in');f&&b.focus();window.dlPsTail&&requestAnimationFrame(dlPsTail)};t.forEach(b=>{b.onclick=()=>{pick(b);g.getBoundingClientRect().top<0&&g.scrollIntoView({block:'start'})};b.onkeydown=e=>{const v=t.filter(x=>getComputedStyle(x).display!='none'),j=v.indexOf(b),d=e.key=='ArrowRight'?1:e.key=='ArrowLeft'?-1:0;d&&(e.preventDefault(),pick(v[(j+d+v.length)%v.length],1))}});const v=t.filter(x=>getComputedStyle(x).display!='none');v.length&&!v.some(x=>x.getAttribute('aria-selected')=='true')&&pick(v[0]);all.push({g,t,P,pick})});const vis=e=>e.getClientRects().length&&getComputedStyle(e).visibility!='hidden';const tail=()=>all.forEach(({g,t,P})=>{const b=t.find(x=>x.getAttribute('aria-selected')=='true');if(!b)return;let el=P(b);while(el.children.length&&!/^(P|H[1-6]|UL|OL|FIGURE|ARTICLE|IMG|BLOCKQUOTE|TABLE|FORM)$/.test(el.tagName)){const k=[...el.children].filter(c=>vis(c)&&!getComputedStyle(c).display.startsWith('inline')).pop();if(!k)break;el=k}const r=el.getBoundingClientRect(),m=Math.max(0,Math.round(g.getBoundingClientRect().bottom-r.bottom+16));g.querySelector('.dl-ps__bar').style.marginBottom=m+'px';g.querySelectorAll(':scope>[role=tabpanel]').forEach(p=>p.style.marginTop=-m+'px')});window.dlPsTail=tail;const tq=()=>requestAnimationFrame(tail);addEventListener('resize',tq);addEventListener('load',tq);tail();const find=id=>{if(id)for(const g of all){const b=g.t.find(x=>g.P(x).id==id||g.P(x).querySelector('#'+CSS.escape(id)));if(b)return[g,b]}};const go=id=>{const r=find(id);if(!r)return;r[0].pick(r[1]);r[0].g.scrollIntoView({block:'start'})};const h=()=>go(location.hash.slice(1));const hit=e=>{const a=e.target.closest&&e.target.closest('a[href*="#"]');return a&&a.pathname==location.pathname&&!e.button&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&find(a.hash.slice(1))};addEventListener('click',e=>{const r=hit(e);r&&r[0].pick(r[1])},true);document.addEventListener('click',e=>{const r=hit(e);r&&r[0].g.scrollIntoView({block:'start'})});addEventListener('hashchange',h);addEventListener('popstate',h);addEventListener('load',h);h()})()}catch(e){console.error('dl-ps',e)}
`;

// ---------------------------------------------------------------- hero image
const HERO_ASSETS = [
  ['dl28-hero-teacher-k12.jpg', 'design-loop/2026-12-02-hero-image/teacher-k12-crop.jpg'],
  ['dl28-hero-teacher-he.jpg', 'design-loop/2026-12-02-hero-image/teacher-he-crop.jpg'],
];
const HERO_HTML = `<div class="hx-media" aria-hidden="true"><img class="hx-room hx-k12" src="/dl28-hero-teacher-k12.jpg" alt="" width="629" height="680" decoding="async"><img class="hx-room hx-he" src="/dl28-hero-teacher-he.jpg" alt="" width="629" height="680" loading="lazy" decoding="async"></div>`;
const HERO_CSS = `
/* Redesign 2026-12: hero image (classroom photo; Higher Ed gets its own) */
.hx-media{position:relative;width:min(100%,540px);margin:2.5rem auto 0;z-index:1}
.hx-room{display:block;width:100%;height:auto;aspect-ratio:629/680;object-fit:cover;border-radius:24px;box-shadow:0 30px 60px -30px rgba(29,33,88,.55)}
html.dl-path-he .hx-k12,html:not(.dl-path-he) .hx-he{display:none}
@media (min-width:1100px){.hx-media{position:absolute;right:clamp(-2.75rem,calc((1280px - 100vw)/4),0px);top:clamp(.5rem,2vw,2rem);width:calc(min(42%,520px)*629/680/.9);margin:0}.dl-hero__lead{max-width:min(25.844em,52%)}}
@media (max-width:640px){.hx-media{margin-top:2rem}}
`;

// ---------------------------------------------------------------- build the pack
function build({ hero }) {
  let h = LIVE.header, f = LIVE.footer, css = LIVE.css;
  h = applyPanels(h);
  if (hero) h = swap(h, '<div class="dl-cover dl-reveal">', HERO_HTML + '<div class="dl-cover dl-reveal">');
  // Jared 2026-12-02: the Proof section button names who runs the demo.
  h = swap(h, '<div class="dl-proof__actions"><a class="dl-btn" href="https://bookings.delphi-me.com/4937208000000036014" data-bookings-open>Schedule a demo</a>', '<div class="dl-proof__actions"><a class="dl-btn" href="https://bookings.delphi-me.com/4937208000000036014" data-bookings-open>Schedule a demo with Dr. Chapman</a>', 'Proof Schedule button');

  // Header: the trailing SalesIQ control, SalesIQ widget and Klenty scripts move to the top of
  // Footer Code (same order, still before any of our page scripts run) to make room.
  const tailStart = h.indexOf('<script>{let z=window.$zoho');
  must(h, '<script>{let z=window.$zoho', 'SalesIQ control script');
  const tail = h.slice(tailStart);
  if (!/klenty/i.test(tail) || !/zsiqscript/.test(tail)) throw new Error('header tail is not the SalesIQ + Klenty block');
  h = h.slice(0, tailStart);
  // The one small <style> in the header moves to Custom CSS.
  const st = h.match(/<style>([^<]*)<\/style>/); if (!st) throw new Error('header style not found');
  h = h.replace(st[0], ''); css += '\n' + st[1] + '\n';
  // The JSON-LD search data (nothing reads it; JSON-LD is valid anywhere in the page) moves too.
  const ld = h.match(/<script type="application\/ld\+json" id="dl-seo">[\s\S]*?<\/script>/);
  if (!ld) throw new Error('JSON-LD not found');
  h = h.replace(ld[0], '');
  f = ld[0] + tail + f;

  // Footer: the big page script moves to a hosted file, loaded at the same spot (no defer, so order is kept).
  const big = [...f.matchAll(/<script>([\s\S]*?)<\/script>/g)].sort((a, b) => b[0].length - a[0].length)[0];
  if (big[0].length < 15000 || !/sessionStorage/.test(big[1])) throw new Error('main footer script not found');
  const siteJs = big[1].trim() + '\n' + PANEL_JS;
  f = f.replace(big[0], `<script src="/${JS_NAME}"></script>`);

  css += PANEL_CSS + (hero ? HERO_CSS : '');
  return { header: h, footer: f, css, js: siteJs };
}

// ---------------------------------------------------------------- local preview shell
const local = new Map(LIVE.manifest.filter(m => /^(assets\/|mewalogo\.gif$)/.test(m.old)).map(m => [m.new, '../../zoho-sites/' + m.old]));
function previewUrls(s, jsPath) {
  return s.replace(/(["'(])\/(dl28-[\w.-]+)/g, (m, q, name) => {
    if (name === JS_NAME) return q + jsPath;
    if (HERO_ASSETS.some(a => a[0] === name)) return q + '../2026-12-02-cutover/pack/assets/' + name;
    return q + (local.get('/' + name) || 'https://www.delphi-me.com/' + name);
  });
}
function preview(p, { hero }) {
  let header = previewUrls(p.header), footer = previewUrls(p.footer, '../2026-12-02-cutover/pack/' + JS_NAME);
  // Preview only: index.html stands in for "/" and index.html?highered for "/highered" (the live
  // code tags bookings Higher Ed when the address contains "highered"; ?he still works).
  // ?page=contact-us (or support, eula, ...) previews that page.
  header = swap(header, 'p=(location.pathname||"/").replace(', 'p=/index[.]html$/.test(location.pathname)?(/[?&]page=([\\w-]+)/.test(location.search)?"/"+RegExp.$1:/[?&](he|highered)\\b/.test(location.search)?"/highered":"/"):(location.pathname||"/").replace(');
  header = header.replace(/<a class=dl-aud__opt href="\/">/g, '<a class=dl-aud__opt href="index.html">').replace(/<a class=dl-aud__opt href="\/highered">/g, '<a class=dl-aud__opt href="index.html?highered">');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, shrink-to-fit=no">
<meta name="robots" content="noindex, nofollow">
<title>Canvas engagement for online K-12 schools · Delphinium</title>
<meta name="description" content="Redesign preview built from the live Zoho pack.">
<!-- Preview only: Zoho's font files don't allow other origins, so the same families come from Google Fonts here -->
<!-- (inlined, because the live neutralizer switches off any fonts.googleapis stylesheet link) -->
<script>fetch('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,560;1,9..144,560&family=Lato:wght@400;700&family=Outfit:wght@300;400;600;700;800&family=Source+Sans+3:ital,wght@0,400;0,600;0,700;1,400&display=swap').then(r=>r.text()).then(t=>document.head.append(Object.assign(document.createElement('style'),{textContent:t})))</script>
<style>
${previewUrls(p.css.replace(/@font-face\s*\{[^}]*url\(\/dl28-font-[^}]*\}/g, ''))}
</style>
</head>
<body>
<!-- Header Code -->
${header}
<!-- Zoho theme content area (empty on these paths) -->
<div class="theme-content-area"></div>
<!-- Footer Code -->
${footer}
</body>
</html>
`;
}

// ---------------------------------------------------------------- write everything
const p = build({ hero: true });
fs.mkdirSync(path.join(PACK, 'assets'), { recursive: true });
fs.writeFileSync(path.join(PACK, 'header.html'), p.header);
fs.writeFileSync(path.join(PACK, 'footer.html'), p.footer);
fs.writeFileSync(path.join(PACK, 'custom.css'), p.css);
fs.writeFileSync(path.join(PACK, JS_NAME), p.js);
for (const [name, src] of HERO_ASSETS) fs.copyFileSync(path.join(ROOT, src), path.join(PACK, 'assets', name));
const report = [
  `Built ${new Date().toISOString()} from live pack 99ee710`,
  `Header Code  ${p.header.length} / ${CAP}  (live ${LIVE.header.length})`,
  `Footer Code  ${p.footer.length} / ${CAP}  (live ${LIVE.footer.length})`,
  `Custom CSS   ${p.css.length}  (live ${LIVE.css.length})`,
  `${JS_NAME}  ${p.js.length}  (upload to Zoho Files; Footer Code loads it from /${JS_NAME})`,
  `Images: ${HERO_ASSETS.map(a => a[0]).join(', ')}`,
];
fs.writeFileSync(path.join(PACK, 'REPORT.txt'), report.join('\n') + '\n');
if (p.header.length >= CAP || p.footer.length >= CAP) throw new Error('over the Zoho cap:\n' + report.join('\n'));

fs.writeFileSync(path.join(ROOT, 'design-loop/2026-12-02-hero-image/index.html'), preview(p, { hero: true }));
fs.writeFileSync(path.join(ROOT, 'design-loop/2026-12-02-product-selector/index.html'), preview(build({ hero: false }), { hero: false }));
console.log(report.join('\n'));
