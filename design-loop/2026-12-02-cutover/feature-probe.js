// Delphinium site feature probe. Paste into the browser console (or run with a
// browser tool) on any page of the live site, staging, or a local mockup.
// It returns { path, pass, fail, results } where each result is [ok, check, detail].
// Read-only except for the optional interactive checks (run(true)), which open
// and close menus and dialogs the way a visitor would. It never submits a form
// or books a time.
(async function run(interactive = true) {
  const R = [], d = document, $ = s => d.querySelector(s), $$ = s => [...d.querySelectorAll(s)];
  const vis = e => { if (!e) return false; const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
  const ok = (c, name, detail = '') => R.push([!!c, name, String(detail).slice(0, 160)]);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const html = d.documentElement, path = location.pathname.replace(/\/index\.html$/, '/');
  const he = /dl-path-he/.test(html.className), home = /dl-path-home/.test(html.className);
  const isMain = home || he;

  // Path detection
  const expect = { '/': 'home', '/highered': 'he', '/contact-us': 'contact', '/support': 'support', '/eula': 'eula', '/purchase-agreement': 'purchase' };
  const cls = (html.className.match(/dl-path-([\w-]+)/) || [])[1];
  ok(cls, 'html has a dl-path-* class', cls);
  if (expect[path]) ok(cls && cls.startsWith(expect[path]), 'path class matches the URL', `${path} -> ${cls}`);

  // SEO and head
  const meta = n => ($(`meta[name="${n}"]`) || $(`meta[property="${n}"]`))?.content;
  ok(d.title && d.title.includes('Delphinium'), 'title names Delphinium', d.title);
  ok(meta('description'), 'meta description', meta('description'));
  ok($('link[rel=canonical]'), 'canonical link', $('link[rel=canonical]')?.href);
  for (const p of ['og:title', 'og:description', 'og:url', 'og:image', 'twitter:card', 'twitter:image']) ok(meta(p), p, meta(p));
  const ld = $$('script[type="application/ld+json"]').map(s => { try { return JSON.stringify(JSON.parse(s.textContent)); } catch (e) { return 'BAD JSON'; } }).join(' ');
  for (const t of ['Organization', 'WebSite', 'SoftwareApplication']) ok(ld.includes(`"@type":"${t}"`), `JSON-LD ${t}`);
  ok(!ld.includes('FAQPage'), 'no FAQPage schema');
  ok($('link[rel=icon][href*="dl28-favicon"]'), 'Delphinium favicon');

  // Site-wide scripts
  const src = $$('script[src]').map(s => s.src).join(' ');
  ok(/klenty_track\.js/.test(src), 'Klenty website tracking script');
  ok(/salesiq/.test(src) || $('#zsiq_float'), 'Zoho SalesIQ chat widget');
  ok(/bookings\.[\w.]+\/assets\/embed\.js/.test(src), 'Zoho Bookings embed.js');
  // Zoho-hosted copies are named /dl28-hubfs-*, which is fine; only real HubSpot hosts count.
  const hs = d.documentElement.outerHTML.match(/[\w.-]*(hubspot\.(com|net)|hs-scripts\.com|hsforms\.(com|net)|\/hs-fs\/hubfs|hubfs\.net)[^"' )]*/gi) || [];
  ok(!hs.length, 'no HubSpot hotlinks or scripts', hs.slice(0, 3));

  // Top bar, nav, audience switch
  ok(vis($('.dl-top')), 'top bar visible');
  const aud = $$('.dl-aud__opt').filter(vis);
  ok(aud.length === 2, 'audience switch has K-12 and Higher Ed', aud.map(a => a.innerText.trim() + '>' + a.getAttribute('href')));
  const cur = aud.find(a => a.getAttribute('aria-current'));
  if (isMain) ok(cur && (he ? /Higher/.test(cur.innerText) : /K-12/.test(cur.innerText)), 'audience switch marks the current audience', cur?.innerText);
  ok($('a[href="#top"]') && /skip/i.test($('a[href="#top"]').innerText), 'skip link to #top');
  ok($('#dl-nav-solutions-btn') && $$('#dl-nav-solutions a').length === 3, 'Solutions menu with 3 products', $$('#dl-nav-solutions a').map(a => a.getAttribute('href')));
  ok($$('.dl-nav a, .dl-nav button').some(a => /Proof/.test(a.innerText)), 'nav: Proof');
  if (!he) ok($$('.dl-nav a').some(a => /In Their Own Words/.test(a.innerText)), 'nav: In Their Own Words (hidden on Higher Ed)');
  ok($$('.dl-nav a[data-bookings-open]').filter(vis).length >= 1, 'nav: Schedule a demo opens the booking dialog');
  ok($('[aria-controls="dl-mnav"]') && $('#dl-mnav'), 'mobile menu button and panel');

  // Booking
  const book = $$('a[data-bookings-open]');
  ok(book.length >= 3, 'Schedule a demo links (data-bookings-open)', book.length);
  ok(book.every(a => /bookings\.delphi-me\.com\/4937208000000036014/.test(a.href)), 'every Schedule link points at the Zoho Bookings page');
  ok($('#dl-book-modal') && $('#dl-book-frame'), 'booking dialog and frame');

  // Home and Higher Ed body
  if (isMain) {
    for (const id of ['hero-heading', 'product', 'control-tower', 'community', 'community-builder', 'makeover', 'engagement-builder', 'mk-stage', 'engagement', 'proof', 'proof-eyebrow', 'easy-to-deploy', 'close-heading'])
      ok(d.getElementById(id), `section #${id}`);
    // A redesign may put sections in tabs, so an inactive tab panel counts as shown.
    const shown = e => vis(e) || !!(e && e.closest('[role=tabpanel]'));
    const vids = $('#videos'), logos = $('#customers');
    ok(he ? !vis(logos) && !vis(vids) : shown(logos) && shown(vids), he ? 'Higher Ed hides logos and videos' : 'K-12 shows logos and videos');
    const broken = $$('a[href^="#"]').map(a => a.getAttribute('href')).filter(h => h.length > 1 && !d.getElementById(h.slice(1)));
    ok(!broken.length, 'every in-page link has a target', broken);
    const yt = $$('a[data-youtube]');
    ok(yt.length >= (he ? 1 : 9), 'YouTube links open in the video dialog', yt.length);
    ok($$('#makeover button').length === 2, 'Makeover Canvas / Canvas + Delphinium toggle');
    if (!he) ok($('#dl-logos-toggle'), 'Pause logos button');
    ok($('#dl-research-open') && $$('#dl-research-modal a[href^="http"]').length >= 7 && $('[data-research-book]'), 'research citations dialog (7+ links, Schedule button)');
    const imgs = $$('img').filter(vis), bad = imgs.filter(i => i.complete && !i.naturalWidth);
    ok(!bad.length, 'no broken visible images', bad.map(i => i.src));
  }

  // Forms
  if (cls === 'contact') {
    const f = $('form[name^="WebToContacts"]');
    ok(f && vis(f), 'contact form visible', f?.action);
    for (const n of ['First Name', 'Last Name', 'Email', 'Account Name', 'CONTACTCF13', 'CONTACTCF17', 'CONTACTCF19', 'Lead Source']) ok(f?.elements[n], `contact field ${n}`);
    ok($$('iframe[src*="recaptcha"]').length || /captcha/i.test(f?.innerHTML), 'contact form captcha');
  }
  if (cls === 'support') {
    const f = $('#dl-su-form');
    ok(f && vis(f), 'support form visible', f?.action);
    ok(f?.elements.returnURL?.value.includes('ticket=thanks'), 'support form returns to ?ticket=thanks', f?.elements.returnURL?.value);
    ok(f?.elements.zsWebFormCaptchaWord && $('#dl-su-captcha-reload'), 'support form captcha and reload');
  }

  // Footer
  const foot = $$('footer a').map(a => a.getAttribute('href'));
  for (const h of ['contact-us', 'support', 'privacy-policy', '#control-tower', '#customers', 'youtube.com/@DelphiniumEngage', 'linkedin.com/company']) ok(foot.some(x => x.includes(h)), `footer link ${h}`);
  ok(d.documentElement.scrollWidth <= innerWidth, 'no sideways scrolling', d.documentElement.scrollWidth - innerWidth);

  // Interactive (opens and closes dialogs only)
  if (interactive) {
    const sb = $('#dl-nav-solutions-btn');
    if (vis(sb)) { sb.click(); await wait(300); ok(sb.getAttribute('aria-expanded') === 'true', 'Solutions opens'); d.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); sb.click(); await wait(300); }
    const b = book.find(vis);
    if (b) {
      const y = scrollY; b.click(); await wait(1500);
      const m = $('#dl-book-modal'), f = m?.querySelector('iframe');
      ok(m && !/\bp\b/.test(m.className) && vis(m.querySelector('.dl-modal__box')), 'booking dialog opens');
      ok(f && /portal-embed/.test(f.src), 'booking frame loads Zoho Bookings', f?.src.slice(0, 90));
      ok(f && /dl_audience%3A(K-12|Higher%20Ed)/.test(f.src) && /landing_page%3A/.test(f.src) && /utm_source%3A/.test(f.src), 'booking passes audience, landing page and UTM', (f?.src.match(/defaultParams=.*/) || [''])[0].slice(0, 140));
      d.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await wait(800);
      ok(/\bp\b/.test(m.className) || !vis(m.querySelector('.dl-modal__box')), 'Escape closes the booking dialog');
      scrollTo(0, y);
    }
    if (isMain) {
      const [c, cd] = $$('#makeover button');
      c.click(); await wait(300); const a1 = c.getAttribute('aria-pressed'); cd.click(); await wait(300);
      ok(a1 === 'true' && cd.getAttribute('aria-pressed') === 'true', 'Makeover toggle switches views');
    }
  }
  const fail = R.filter(r => !r[0]);
  return { path: location.pathname + location.search, cls, pass: R.length - fail.length, fail: fail.map(r => r[1] + (r[2] ? ' :: ' + r[2] : '')), results: R };
})();
