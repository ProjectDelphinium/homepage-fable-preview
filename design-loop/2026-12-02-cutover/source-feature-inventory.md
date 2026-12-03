# Live site feature inventory (www.delphi-me.com, Zoho Sites)

Read-only inventory taken from `origin/main` (head `99ee710`, Klenty, live 2026-11-23). Purpose: a regression checklist for the redesigned homepage at cutover. It lists behaviour, not copy.

## 0. Where things live (read this first)

| Pack file | Size (chars) | Cap | What it carries |
|---|---|---|---|
| `dist/…zoho-header.html` → **Header Code** (site-wide) | **44,873** | 44,900 (**27 left**) | JSON-LD, OG/Twitter image, favicon, preloads/preconnects, Bookings `embed.js`, **neutralizer**, **skip link**, **path script** (html classes, title, meta), **`.dl-top` nav + mobile menu**, audience `aria-current` script, **the entire homepage `<main class="dl-home">`** (incl. inline HE hero-lead script), **`#dl-modal` video modal**, SalesIQ teaser `<style>`, SalesIQ control script and widget, **Klenty**. |
| `dist/…zoho-footer.html` → **Footer Code** (site-wide) | **44,887** | 44,900 (**13 left**) | `/contact-us` and `/support` bodies (`main.dl-sub`), `footer.dl-footer`, research, contact and book modals, `dlJs`/`dlIdle` + Desk captcha script, **UTM/SalesIQ tracking script**, then **all page JS** (terser-minified). |
| `dist/…zoho-custom.css` → **Custom CSS** | 140,296 | none stated | Zoho chrome hide, self-hosted fonts, every visual rule, **path show/hide rules**, **`--dl-he` (Higher Ed copy + video swap map)**, Watch-card thumbnails, SalesIQ teaser text, legal-page layout, font-swap fallbacks. |

**Important: `homepage-sites-v5.html` (the source) is behind the live `dist/`.** The `dist` files were hand-patched after the last build. These live features are **not in the source file**:
- the UTM/SalesIQ tracking script, Bookings `defaultParams` and CRM hidden fields (footer)
- renamed warm-up globals: `self.dlYT` and `self.dlBk` (source: `dlWarmYt` and `dlWarmBookings`)
- the SalesIQ control script and widget, the teaser-hide `<style>` and Klenty (header)
- the `/support` intro line, the support "Watch" video link, required asterisks, and `required` on First Name and School Name (no `novalidate` on the live support form)

A redesign built only from the source file would silently drop all of these. **Use `dist/` as the baseline for the regression test.**

Because the homepage body is inside Header Code, swapping the homepage means rewriting Header Code. A hero image plus any new markup will not fit in the 27 characters left unless something else moves out (for example, the `#dl-modal` markup, or some homepage sections moved to Footer Code).

Legend for **Where**: H = Header Code, F = Footer Code, C = Custom CSS, Z = Zoho page settings or native page body.

---

## 1. Path detection and per-path display (9 features)

The path script (H, inline `<script>` right after the skip link) normalises `location.pathname` by stripping trailing slashes, then adds exactly one class to `<html>`:

| Path | Class | Shows |
|---|---|---|
| `/`, `/home`, `homepage-sites-v5(.zoho-ready).html` | `dl-path-home` | nav, homepage `main.dl-home`, footer |
| `/highered` | `dl-path-he` | homepage with Higher Ed swaps (K-12-only blocks hidden) |
| `*/contact-us` | `dl-path-contact` | nav, `main.dl-sub[data-dl-page=contact]`, footer |
| `*/support` | `dl-path-support` | nav, `main.dl-sub[data-dl-page=support]`, footer |
| `*/eula`, `/zcms*` | `dl-path-eula` | nav, native Zoho page body styled as a document, footer |
| `*/purchase-agreement` | `dl-path-agree` | same as eula |
| `*/privacy-policy` | **`dl-path-eula`** (`pp` maps to the eula class) | same as eula, with its own title and meta |
| anything else | `dl-path-other` | nav and footer only |

| Feature | Where | Paths | Test step | Expected |
|---|---|---|---|---|
| Path class on `<html>` | path script (H) | all | On each path, run `document.documentElement.className` in the console | Exactly one `dl-path-*` class, as in the table (privacy-policy → `dl-path-eula`) |
| Homepage body hidden off-home | `html.dl-path-{contact,support,eula,agree,other} main.dl-home{display:none}` (C) | all non-home | Load `/contact-us` | No hero or homepage sections. Nav, form and footer only |
| Subpage bodies shown only on their path | `.dl-sub{display:none}` plus `html.dl-path-contact [data-dl-page=contact]` and `html.dl-path-support [data-dl-page=support]` (C) | /contact-us, /support, / | Load `/` | Neither the contact nor the support form is visible on the homepage |
| Theme content area hidden except on legal pages | `html[class*=dl-path-]:not(.dl-path-eula):not(.dl-path-agree) .theme-content-area{display:none!important}` and the `.zpsection` rules (C) | all | Load `/` and `/eula` | `/`: no Zoho theme sections. `/eula`: native legal text visible |
| Legal document layout | `html.dl-path-eula/agree .theme-content-area …` (about 760px, site fonts, h1–h4, lists, links) (C) | /eula, /purchase-agreement, /privacy-policy | Load each | Legal text in site typography, centred column, nav and footer around it |
| Neutralizer: theme CSS off | first `<script>` in H: disables `link[rel=stylesheet]` matching `/template/`, `zsite-core`, `webfonts.zoho`, `fonts.googleapis` (`media="not all"`, `data-dl-off=1`); MutationObserver plus a DOMContentLoaded sweep, disconnects 4 s later; skipped on `/zcms*` | all | Run `document.querySelectorAll('[data-dl-off]').length` in the console | > 0. No Zoho theme fonts or layout bleed |
| Neutralizer: strips legacy snippet content | same script: inside `.theme-content-area, .zpcontent-container, [data-element-type]` it neuters `style`, `script` (`type=text/plain`), `img`/`source`/`video`/`iframe` (src removed) and `link`. **Not** on eula, purchase-agreement or privacy-policy | all except legal | Load `/`, then inspect `.theme-content-area script` | Scripts have `type="text/plain"`. Nothing from the legacy Home snippet renders or plays |
| `#top` target moved per path | `pathChrome()` (F): homepage → `main.dl-home#top`. contact/support → `#top` moves to that `main.dl-sub`. legal → `.theme-content-area` (tabindex -1). other → `.dl-nav` | all | On `/support`, Tab once and press Enter on "Skip to main content" | Focus lands on the support `main`, not the hidden homepage |
| `/zcms` treated as legal | path regex `/\/eula$|^\/zcms/` (H) | Zoho preview URLs | (Editor preview only) | Gets the eula class |

## 2. Audience switch: K-12 and Higher Ed (8 features)

| Feature | Where | Paths | Test step | Expected |
|---|---|---|---|---|
| "My institution is" K-12 / Higher Ed pill (desktop) | `nav.dl-aud > .dl-aud__seg a.dl-aud__opt` (real links `/` and `/highered`) (H) | all | Desktop ≥720px: click "Higher Ed" | Navigates to `/highered` (full page load, not JS) |
| Same pill inside the mobile menu | `.dl-mnav__aud .dl-aud__opt` (H) | all | <980px: open the menu, tap K-12 | Navigates to `/` |
| `aria-current="page"` on the active option | inline script at the end of `.dl-top` (H): matches `dl-path-(home|he)`; even index → K-12, odd → HE | /, /highered | Run `$$('.dl-aud__opt[aria-current]')` in the console | `/`: both K-12 links. `/highered`: both HE links. Subpages: none |
| Higher Ed copy swap from a CSS variable | `--dl-he` on `html` (**C**) split on `||`; footer IIFE (F) writes `.dl-hero__lead`, `.dl-proof__davis .dl-card__txt`, `.dl-proof__davis .dl-card__ctx` (innerHTML), `.dl-cover__upto`, `.dl-cover__num`, `#proof-study-heading`, `.dl-proof__davis .dl-card__num` (text), `.dl-proof__study-punch` (innerHTML), then adds `html.dl-he-ready` | /highered | Load `/highered` | Hero cover reads "Cut fail-rate up to / 47%!". Proof card reads "Utah Valley University studies / 47%". Hero lead says "early-warning system for teachers" (no parents) |
| Hero lead pre-paint on HE | inline `<script>` inside `.dl-hero__actions` (H): sets `.dl-hero__lead` from `--dl-he` segment 0 and makes it visible. Retitles the first `.dl-hero .dl-link` to "Watch: Higher Ed, elevated" | /highered | Hard-reload `/highered` with the footer script blocked | Hero lead still shows the HE wording |
| Anti-flash hide until swap | `html.dl-path-he .dl-hero__lead, .dl-cover__stat, .dl-proof__result--davis{visibility:hidden}`, visible again with `.dl-he-ready` (C) | /highered | Throttle to Slow 3G, load `/highered` | No flash of the K-12 31% figure |
| HE video ID swap | last `--dl-he` segment is K-12/HE ID pairs: `id9dqfNZsf4→9mfMC9jC6lU`, `xC1b-9bZW4w→MBYmCCeZqxo`, `acjbTVs8IUM→4vzDJ1poyvU`, `Ek-BBS8rP_0→63Iu4Xxg_tg`, `ejtU7miZWD4→xbdP6GSjPgY`, `L90IoF6LGAE→U615qsZh8bc`. Rewrites `data-youtube` and `href` (F). `UgEyq7gUWmM` (proof) is not swapped | /highered | Click each Watch card on `/highered` | HE video plays. The thumbnail changes too (CSS keyed on `data-youtube`) |
| K-12-only blocks hidden on HE; `.dk`/`.dh` copy pairs | `html.dl-path-he` hides `.dl-logos-section`, `.dl-videos`, `.dl-teach__family`, `.dl-k12`, `a[href="#customers"]`, `li:has(>a[href="#customers"])`. `.dh` hidden by default; on HE `.dk` is hidden and `.dh` is inline. `.dl-case .dl-he` card shown only on HE (C) | /, /highered | Compare `/` and `/highered` | HE: no logo strip, no "Hear it from educators" videos, no parent lines, no "In Their Own Words" nav or footer links, NCES card shown. `/`: no HE text |

## 3. Navigation (top bar, Solutions dropdown, mobile menu, anchors) (11 features)

| Feature | Where | Paths | Test step | Expected |
|---|---|---|---|---|
| Sticky top bar with banner landmark | `div.dl-top[role=banner]` (`position:sticky`); inner `header.dl-nav[role=none]` (H, C) | all | Scroll any page | Bar stays on top. The accessibility tree shows one banner that contains the logo |
| Logo → top | `a.dl-nav__logo[href="#top"]`, `/dl28-logo-new.svg`, preloaded (H) | all | Click the logo on `/` | Scrolls to the top. On subpages, goes to `https://www.delphi-me.com/` (rewritten, see 12) |
| Solutions dropdown | `navDrop()` (F); `#dl-nav-solutions-btn[aria-expanded]` and `#dl-nav-solutions[hidden]` | all | ≥980px: hover "Solutions" | Panel opens on hover and closes 100 ms after mouse leave |
| Dropdown click, keyboard and outside close | same | all | Tab to Solutions, Enter, then Escape. Click outside. Tab out | Toggles `aria-expanded`. Escape closes and returns focus to the button. Outside click and focus-out close it |
| Dropdown items | `#control-tower`, `#community-builder`, `#engagement-builder` (eyebrow IDs) | all | Click each | Scrolls so the eyebrow sits under the bar. The panel closes |
| Desktop links | "In Their Own Words" `#customers`, "Proof" `#proof-eyebrow` (H) | all (`#customers` hidden on HE) | Click each | Correct section, eyebrow aligned (`#customers` has a custom `scroll-margin-top`) |
| Mobile menu | `mobileMenu()` (F); `#dl-mnav-btn`, `nav#dl-mnav[hidden]`, `#dl-mnav-scrim` (H) | all | <980px: tap the hamburger | Menu and scrim show. `aria-expanded=true`, label "Close menu", page scroll locked (`html overflow:hidden`) |
| Mobile menu close paths | same | all | Escape. Tap the scrim. Tap a link. Resize to ≥980px | Each closes it. Escape returns focus to the button. A Schedule link parks focus on the button, then opens Bookings |
| Same-page anchor scroll | `anchorScroll()` (F): capture click on `a[href^="#"]`, `pushState`, forces `.dl-reveal` in, `scrollIntoView()`. Re-pins on `popstate` and `load`. Sets `html.style.scrollBehavior="auto"` | /, /highered | Click Proof twice, then browser Back | Lands every time (also a second click on the same hash). Back returns to the previous anchor |
| Sticky-bar offset | `html{scroll-padding-top:calc(var(--dl-nav-h)+var(--dl-anchor-gap))}`, `--dl-nav-h` 3.75rem (3.5rem <720px); `#customers{scroll-margin-top:…}` (C) | all | Click any anchor | Target is not under the bar |
| Deep link on load | same `pinHash()` on load | / | Open `/#proof-eyebrow` | Opens scrolled to Proof |

## 4. CTAs and Zoho Bookings (11 features)

All "Schedule a demo" buttons: `a.dl-btn[data-bookings-open]` with `href="https://bookings.delphi-me.com/4937208000000036014"` (no-JS fallback). On the live pack there are **11**: nav, mobile menu, hero, Control Tower, Community Builder, Makeover, Engagement Builder, Proof, How, Close (all in Header Code) and footer. Count them again on the redesign. Research modal: `a[data-research-book]`.

| Feature | Where | Paths | Test step | Expected |
|---|---|---|---|---|
| Schedule a demo opens the Bookings modal | Bookings IIFE (F): each `[data-bookings-open]` → `dialog.open` | all | Click every Schedule button | `#dl-book-modal` opens over the page (left rail plus the calendar iframe). No navigation |
| Bookings embed URL | iframe `https://bookings.delphi-me.com/portal-embed#/4937208000000036014` + `self.dlBP` (`?defaultParams=…`) (F) | all | Inspect `#dl-book-frame iframe` | src matches, with a `defaultParams` query (see 9) |
| Parked preload (class `p`, `inert`) | `#dl-book-modal.p` (6px strip, z-index -1, opacity 1) (C); dlDialog `park:1`; `inert` dropped on open and set on close (F) | all | Before clicking, inspect `#dl-book-modal` | Has class `p` and `inert`. The iframe exists after load and idle (below) |
| Lazy iframe creation | `addEventListener("load", …dlIdle(ensureIframe, pointer:fine?300:2000))` (F) | all | Network tab, load `/` | Bookings iframe requested only after window `load` (+0.3 s mouse, +2 s touch) |
| Intent warm-up | capture `pointerover`/`focusin`/`touchstart` on `[data-bookings-open],[data-research-book],a[href$='#schedule-demo']` → `self.dlBk()`; on `[data-youtube]` → `self.dlYT(id)` (F) | all | Hover Schedule right after load | Iframe created at once |
| Close Bookings | `[data-book-close]` (backdrop and ✕), Escape (dlDialog) | all | Open, then press Escape, click the backdrop, click ✕ | Closes. Focus returns to the clicked button. Scroll unlocks. Class `p` and `inert` restored |
| `#schedule-demo` hash opens Bookings | `openIfScheduleHash()` on load and `hashchange` → `dlOpenBookings()`, then `history.replaceState` removes the hash and keeps path and query (F) | all | Open `https://www.delphi-me.com/?x=1#schedule-demo`, then set `location.hash='#schedule-demo'` again | Modal opens both times. URL becomes `/?x=1` |
| Globals for other code | `window.dlOpenBookings`, `window.dlBookingsFallback`, `self.dlBk` (F) | all | Run `typeof dlOpenBookings` | `"function"` (SalesIQ depends on it) |
| Research modal | `#dl-research-open[data-research-open]` ("Read the research", in Proof) → `#dl-research-modal` (F); `window.dlOpenResearch` | /, /highered | Click "Read the research" | Citations modal, focus in panel. Escape, backdrop and ✕ close it |
| Research → Schedule | `[data-research-book]` closes research, then `dlOpenBookings(e)` (F) | /, /highered | In the research modal, click Schedule a demo | Research closes, Bookings opens |
| Bookings `embed.js` and preconnects | H: `<script src="https://bookings.nimbuspop.com/assets/embed.js" defer>`, preconnect `bookings.nimbuspop.com`, `bookings.delphi-me.com`, `www.youtube.com`, `i.ytimg.com` | all | View source | Present (the embed is a plain iframe; `embed.js` may be vestigial, but keep it unless proven unused) |

Video triggers on live: 7 Watch cards (hero `id9dqfNZsf4`, Control Tower `xC1b-9bZW4w`, Community Builder `acjbTVs8IUM`, Makeover `Ek-BBS8rP_0`, Engagement Builder `ejtU7miZWD4`, Proof `UgEyq7gUWmM`, How `L90IoF6LGAE`), 2 educator cards (`Tp3IO0TzvM0`, `3N0SXpFT36w`, posters `/dl28-hubfs-*thumb.png`), and 1 on /support (`02HnN8nScr4`). Research citation links open in a new tab (`rel=noreferrer`).

## 5. Video (YouTube modal, warm-up, Watch cards) (10 features)

| Feature | Where | Paths | Test step | Expected |
|---|---|---|---|---|
| YouTube triggers | `a[data-youtube]` (Watch cards `a.dl-link`, educator cards `a.dl-play`); `href` = `youtube.com/watch?v=…` as the no-JS fallback (H; support video in F) | /, /highered, /support | Click each | Opens `#dl-modal` and plays. Does not leave the page |
| Capture-phase click handler | `document.addEventListener("click", …, true)` on `[data-mux],[data-youtube]`; ignores clicks inside `.theme-content-area`; stops propagation (beats the legacy Mux snippet) (F) | all | Click a Watch card | Only our modal opens |
| Video modal | `#dl-modal` (role=dialog box, `#dl-modal-title`, `[data-close]`) (**H**, must come before the legacy snippet's duplicate `#dl-modal` in the DOM) | all | Open, then Escape, backdrop, ✕ | Closes, playback stops (`stopVideo`: `stopVideo`/`pauseVideo` postMessage, frame emptied). Focus returns to the trigger |
| Modal title from label | `videoLabel(el)`: `data-title`, else text minus icon and the hidden `.dk`/`.dh` variant, else aria-label | all | Open the hero video on `/` and on `/highered` | Title "Watch: Online learning, elevated" / "Higher Ed, elevated". No durations |
| Embed parameters | `ytEmbedUrl`: `enablejsapi=1&rel=0&modestbranding=1&playsinline=1&cc_load_policy=0&iv_load_policy=3&hl=en&origin=…` | all | Inspect the iframe src | Matches |
| Warm player for instant play | `ensureYtWarm(id)`: off-screen iframe titled "YouTube preload" (fixed at -9999px), moved into the modal with `moveBefore` (Chrome 133+; otherwise `appendChild`) | all | Hover a Watch card, wait 2 s, click | Plays almost at once |
| Warm first visible video at idle | `load` → `dlIdle(scheduleVideoWarm,1500)`: first `a[data-youtube]` with an `offsetParent` (F) | all | Network tab, load `/` | One YouTube embed loads about 1.5 s after load, not before |
| Autoplay and caption suppression | `playVideo` postMessage at 0/120/400 ms and on `onReady`; `unloadModule captions` at 0/120/400/1000/2000 ms and on state messages (F) | all | Play a video with CC preference on | Plays unmuted after click. Captions usually off (best effort) |
| Warm frame out of tab order | `iframe[title="YouTube preload"]{visibility:hidden}` (C); host `aria-hidden` | all | Tab through `/` after load | No focus stop on a hidden player |
| Watch-card thumbnails and spinner | per-ID CSS `a.dl-link[data-youtube="ID"]{--dl-t:url(img.youtube.com/vi/ID/maxresdefault.jpg)}` for all 14 IDs (C); `#dl-modal .dl-modal__frame::before` spinner (C) | all | View Watch cards on `/` and `/highered` | Thumbnails show and follow the HE swap. A spinner shows until the player paints |

Legacy: the Mux path (`data-mux`, `openVideo`, `ensureMuxWarm`, `stream.mux.com`) is still in the JS, but no `data-mux` triggers remain in the markup. SNIPPETS-V5 §4 (Mux table) is stale.

## 6. Interactive page sections (5 features)

| Feature | Where | Paths | Test step | Expected |
|---|---|---|---|---|
| Makeover before/after toggle | `.dl-seg button[data-view][aria-pressed]`, `#mk-stage[data-view]` (H, F, C) | /, /highered | Click "Canvas", then "Canvas + Delphinium" | Stage swaps sides. `aria-pressed` follows |
| Makeover auto-reveal | IO threshold 0.45 on `#mk-stage`: adds `is-in` and switches to "after" (desktop 250 ms; mobile ≤859px starts on "before" and flips after 1.3 s) unless the user already picked; reduced motion → `is-in` at once (F) | /, /highered | Mobile: scroll to Makeover without tapping | Shows Canvas, then flips to Canvas + Delphinium |
| Logo marquee with pause | `.dl-logos` marquee (`@keyframes dl-logos-marquee`), `.dl-logos__list--clone[aria-hidden]`, `#dl-logos-toggle` toggles `.is-paused` and the label "Pause logos"/"Play logos" (F, C); stops under reduced motion (C) | / | Click the pause button | Strip stops. Label and title change |
| Scroll reveal | `.dl-reveal` fades in when `.js` is set; IO threshold 0.12, rootMargin -40px → `is-in`; reduced motion or no IO → all in at once; `.dl-reveal:has(:target)` forced visible (F, C) | /, /highered | Scroll down | Blocks fade in once. Nothing stays invisible |
| Font-swap CLS guard | `document.fonts.load(...)` → `html.dl-ff`; `html:not(.dl-ff)` em max-widths and the metric-matched `Outfit FB`/`Source Sans 3 FB`/`Fraunces FB` fallbacks (F, C) | all | Load with cache off | No line-wrap jump when the fonts land. `dl-ff` gets added |

## 7. Forms (12 features)

### 7a. Contact: Zoho CRM Web-to-Contact

`form#webform3131408000003185015` (F) POSTs to `https://crm.zoho.com/crm/WebToContactForm`. Live hidden values: `xnQsjsdp` `ef0fdb57…`, `xmIwtLD` `7bd54559…`, `actionType` `Q29udGFjdHM=`, `returnURL` `https://www.delphi-me.com/contact-us?contact=thanks`, `CONTACTCF3` "Website Contact Us", honeypot `aG9uZXlwb3Q`. SNIPPETS-V5 still lists the older `bc4e45…`/`81a68c…` values, which are stale.

| Feature | Where | Paths | Test step | Expected |
|---|---|---|---|---|
| Contact page form | `main.dl-sub[data-dl-page=contact]` (F) | /contact-us | Load | Fields: First, Last, Email, Phone (optional), School or District, Role (optional), Message (optional), Canvas course URL (optional), reCAPTCHA, SMS consent checkbox `CONTACTCF53` (links to `/privacy-policy` and `/eula`), "Send message" |
| Client validation | `checks` on First, Last, Email (format: `@` and dot), Account; error `<p>`s with `aria-describedby`, `aria-invalid`, validated on blur and input; first bad field focused (F) | /contact-us | Submit empty | Inline errors and focus on First Name. No POST |
| reCAPTCHA v2 | `div.g-recaptcha#recap3131408000003185015` sitekey `6LcnUtkt…`, `data-callback=dlRecaptchaOk`; `api.js` injected by `dlJs` at once on /contact-us, or when the contact modal opens; submit blocked with "Please confirm you are not a robot." unless verified (F); empty slot collapsed by CSS `:has(>.g-recaptcha:empty)` (C) | /contact-us, modal | Fill the fields, skip the captcha, submit | Captcha error, no POST. Then tick it, submit → button "Sending..." (disabled), POST to CRM |
| Thank-you on `/contact-us?contact=thanks` | contact IIFE: hides `[data-cu-view=form]`, shows `[data-cu-view=done]`, strips `contact` from the query (F) | /contact-us | Open `/contact-us?contact=thanks&a=1` | "Thanks for reaching out." URL becomes `/contact-us?a=1` |
| Contact modal (form moved in) | on every path except contact, the same form node is moved into `#dl-contact-modal [data-contact-view=form]` (F). **No `[data-contact-open]` trigger exists in the live markup**; it opens only through `dlOpenContact()` or `?contact=thanks` | all except /contact-us | Run `dlOpenContact()` on `/` | Modal with the form. Focus on First Name. reCAPTCHA loads |
| Homepage `?contact=thanks` | opens the contact modal in the thanks view, announces it in `#dl-contact-live` (aria-live), strips the query (F) | / only (`dl-path-home`) | Open `/?contact=thanks` | Modal "Thanks for reaching out." with a Close button. Query removed |
| Staging CRM ids | if `data-site-origin` ≠ `https://www.delphi-me.com` and not on the contact page: swaps to staging `xnQsjsdp 33c9e1be…`, `xmIwtLD c80403ce…`, `CONTACTCF3` "(staging)", `returnURL` = origin + `/?contact=thanks` (F) | non-contact paths | Run `document.querySelector('[name=CONTACTCF3]').value` on `/` | Live: "Website Contact Us" (prod values kept) |
| CRM web-form analytics | `<script id=wf_anal async src="https://crm.zohopublic.com/crm/WebFormAnalyticsServeServlet?rid=…">` inside the form (F) | all (form is site-wide) | Network tab | Loads async (not parser-blocking) |
| Attribution hidden fields | tracking script appends hidden inputs to `[action*=WebToContact]`: `CONTACTCF13..16` = utm source/medium/campaign/content, `CONTACTCF17` landing page, `CONTACTCF18` referrer, `CONTACTCF19` audience ("K-12"/"Higher Ed"), `CONTACTCF12` "Contact Form", `Lead Source` "Website - Contact Form" (F) | all | Open `/contact-us?utm_source=t1` in a fresh tab, inspect the form | Hidden inputs present with `t1` |

### 7b. Support: Zoho Desk WebToCase

`form#dl-su-form` (F), multipart POST to `https://desk.zoho.com/support/WebToCase`. `xnQsjsdp edbsnd59…`, `xmIwtLD edbsn9b4…`, `xJdfEaS` (captcha digest), `actionType Q2FzZXM=`, `returnURL https://www.delphi-me.com/support?ticket=thanks`.

| Feature | Where | Paths | Test step | Expected |
|---|---|---|---|---|
| Support page form | `main.dl-sub[data-dl-page=support]` (F); live intro "Need a hand? Create a support ticket…" plus Watch link `02HnN8nScr4`; required asterisks through an inline `<style>` `#dl-su-form .sl[for]::after` | /support | Load | First, Last (required), School, Email, Ticket short name, Course URL ("N/A allowed"), Description, captcha image and Reload, 5 attachments (20 MB note), "Send ticket". The Watch link opens the video modal |
| Validation and size check | JS checks Last, Email (format), Subject, Course, Description, Captcha; any attachment > 20,971,520 bytes → "Each attachment must be 20 MB or smaller." Live form has **no `novalidate`**, so native `required` (also First Name and School) runs first (F) | /support | Attach a 25 MB file and submit | Blocked with the file error. Button "Sending..." only when valid |
| Desk captcha | `dlJs(jQuery 3.5.1 from ajax.googleapis.com)` only when `dl-path-support`, then `jQuery.noConflict(true)`; `window.zsRegenerateCaptcha` GETs `desk.zoho.com/support/GenerateCaptcha?action=getNewCaptcha` → `#zsCaptchaSrc` src plus `#xJdfEaS` (F) | /support | Load, then click Reload | Captcha image appears and changes. Zoho's own jQuery untouched. jQuery not loaded on other paths |
| `?ticket=thanks` | hides the form view, shows `[data-su-view=done]`, `dlStripQuery("ticket")` (F) | /support | Open `/support?ticket=thanks` | "Thanks. Your ticket was sent." Query removed |

## 8. Dialog accessibility engine (shared by all 4 modals) (1 feature, 6 checks)

`dlDialog(modal, opts)` (F) is used by video, Bookings, research and contact.

| Check | Test step | Expected |
|---|---|---|
| Scroll lock | Open any modal and try to scroll | `html` and `body` `overflow:hidden`. Restored on close |
| Initial focus | Open | Focus on ✕ (video, Bookings), the panel (research) or First Name / Close (contact) |
| Escape | Press Esc | Closes |
| Tab trap | Tab and Shift+Tab repeatedly | Focus cycles inside the modal |
| Focus pull-back from iframe | Tab out of the Bookings or YouTube iframe | `focusin` listener pulls focus back to the first focusable in the modal |
| Focus return | Close | Focus returns to the trigger (or the active element if the trigger is now hidden, for example a mobile menu link) |

## 9. Tracking and analytics (9 features)

No Google Analytics, GTM, gtag or Zoho PageSense anywhere in the pack. No cookie or consent banner. The only consent logic is the GPC check for Klenty and the SMS opt-in checkbox.

| Feature | Where | Paths | Test step | Expected |
|---|---|---|---|---|
| First-touch UTM capture | tracking script (F, `try{}` before the dialog code): on the first page of a session stores `sessionStorage.dlU` = {lp, rf, source, medium, campaign, content} (`;:` stripped; source defaults to the referrer host if it isn't delphi-me, else "(direct)") | all | New tab: `/?utm_source=a&utm_medium=b`, then run `sessionStorage.dlU` | JSON with source `a`, medium `b`, lp `/` |
| Bookings attribution | `w.dlBP='?defaultParams='+encodeURIComponent('utm_source:…;utm_medium:…;utm_campaign:…;utm_content:…;landing_page:…;dl_audience:K-12|Higher Ed')`, appended to the Bookings iframe src (F) | all | Inspect the Bookings iframe src | Contains `defaultParams` with those keys |
| SalesIQ custom action `demo_click` | click on `[data-bookings-open],[data-research-book],[href$="#schedule-demo"]` → `T('demo_click')` → `$zoho.salesiq.visitor.customaction` (retries 30×1 s until SalesIQ is ready) (F) | all | Click Schedule, then check the SalesIQ visitor timeline | `demo_click` action logged |
| `audience_switch` | click on `.dl-aud__opt` (F) | all | Click Higher Ed | Logged |
| `contact_submit` | URL contains `contact=thanks` on load (F) | /contact-us, / | Open `/contact-us?contact=thanks` | Logged once |
| `video_play` | `message` from a youtube origin with `"playerState":1`, once per page (`w.dlV`) (F) | all | Play a video | Logged once |
| CRM attribution fields | see 7a | all | | |
| Klenty website tracking | last block of H: on `load`, if the path matches `^/(home|highered|contact-us|eula|purchase-agreement|privacy-policy)?/?$` **and** `!navigator.globalPrivacyControl`, sets `__kl__tr__Id='6af1d796337558f365fb5e3e'` and injects `https://prod-kl-website-tracking.s3.amazonaws.com/klenty_track.js` (async) | /, /home, /highered, /contact-us, legal; **not** /support or /schedule-jared | Network tab on `/` and `/support`; then with GPC on | `/`: `klenty_track.js` after load. `/support`: none. GPC: none |
| Zoho CRM form analytics | `wf_anal` (see 7a) | all | | |

## 10. Zoho SalesIQ chat (8 features, all in Header Code)

| Feature | Where | Paths | Test step | Expected |
|---|---|---|---|---|
| Widget | `<script id="zsiqscript" src="https://salesiq.zohopublic.com/widget?wc=siq43657238767afe…" defer>` (H) | all | Load `/` | Chat bubble appears after window `load` |
| Hide chat while Bookings is open | inline script: on click of `[data-bookings-open],[data-research-book]`, `hashchange` to `#schedule-demo`, or `ready` with the `#schedule-demo` hash → `floatwindow.visible('hide')` at 0/1/2/4/7/10 s while `#dl-book-modal.inert===false` (H) | all | Open chat, then click Schedule a demo | Chat window closes and stays closed |
| Hide teaser while Bookings is open | `<style>html:has(#dl-book-modal:not([inert])) #zs-fl-tip{display:none!important}</style>` (H) | all | Open Bookings while the "Hi" teaser shows | Teaser hidden. It returns on close |
| Teaser text override | `#zs-fl-tip .zsiq-tultip-desc{font-size:0}` + `::after{content:"Questions about Delphinium? I can help."}` (**C**) | all | Wait for the teaser | Shows that text |
| One-tap demo from the bot | `S.chat.agentMessage`: message matching `/^Opening our sch/` → `dlOpenBookings()` and hide chat (H) | all | In chat, tap "Schedule a demo" | Bookings modal opens. Chat hides |
| Audience to SalesIQ | `localStorage.dlA` = `he` on any URL containing `highered`, or on `.dl-aud__opt` click (`he`/`k12`); on ready `visitor.info({audience})`; if `he`, `visitor.cpage(location+'#highered')` (H) | all | Visit `/highered`, then `/`, open chat | Bot shows the Higher Ed menu. `localStorage.dlA==='he'`. Address bar unchanged |
| Skip messenger Home | on `floatwindow.open`, clicks `.home-option-wrap [data-zsqa=chat]` or `[data-zsqa=listitem]` in `#siq_chatwindow` at 0.3–6 s (H) | all | Returning visitor: open chat | Lands in the Delphi greeting, not the Home tab |
| Reset `siq_embed` once per session | `sessionStorage.d || localStorage.removeItem('siq_embed')` (H) | all | New tab | `siq_embed` cleared once per browser session |

## 11. SEO pack (11 features)

| Feature | Where | Paths | Test step | Expected |
|---|---|---|---|---|
| Per-path `<title>` | path script `M[k]` (H). No static `<title>` in Header Code (the build fails if one returns) | all | Run `document.title` | `/` "Canvas engagement for online K-12 schools · Delphinium". `/highered` "Canvas engagement for colleges and universities · Delphinium". Contact, Support, EULA, Purchase agreement and Privacy policy each "· Delphinium". Other paths fall back to home |
| Meta description (one only) | path script sets or creates one, removes duplicates (H) | all | Run `$$('meta[name=description]').length` | 1, with the per-path text (home "Up to 31%…", HE "…47%… 67%") |
| og:title, og:description, og:url | `up()` in the path script; og:url = `https://www.delphi-me.com` + path map (H) | all | Inspect the head | Match the title and description. og:url canonical-style |
| Twitter tags | twitter:title, description, url, `card=summary_large_image` (H) | all | Inspect | Present |
| OG and Twitter image | static: `og:site_name` Delphinium, `og:image` `/dl28-og-default.jpg` 1200×630 + alt, `twitter:image` + alt (H) | all | Inspect | Present |
| JSON-LD graph | `<script type="application/ld+json" id="dl-seo">`: Organization (Delphi M.E. LLC, logo, email support@, sameAs YouTube/LinkedIn/Facebook/X, ContactPoint), WebSite, SoftwareApplication (offer URL `https://delphi-me.com/schedule-jared`). **No** FAQPage, SearchAction, ratings or price (H) | all | Rich Results Test | 3 valid entities, no errors |
| Remove Zoho schema and keywords | path script removes `meta[name=keywords]` and `#schemagenerator` (H) | all | Inspect | Neither present |
| Canonical | **not in the pack.** Zoho page SEO fields write each page's self canonical and og:url (Z; `zoho-sites/SEO.md`) | all | Inspect `link[rel=canonical]` | One self canonical per page (from Zoho) |
| Static per-page title and description for non-JS crawlers | Zoho page SEO fields (Z) | all | View the raw HTML (curl) | Zoho-written title and description |
| No noindex | source preview has `noindex,nofollow`; the build strips it and fails if it reaches Header Code | all | Run `$$('meta[name=robots]')` | No noindex from our pack |
| hreflang | **none** (single-language site) | — | — | No change expected |

## 12. Site-origin and link rewriting (4 features)

| Feature | Where | Paths | Test step | Expected |
|---|---|---|---|---|
| `data-site-origin` switch | `.dl-top[data-site-origin="https://www.delphi-me.com"][data-site-origin-production=…]` (H) → `window.dlSiteOrigin` (F) | all | Run `dlSiteOrigin` | `"https://www.delphi-me.com"` |
| `data-site-path` → absolute | footer Contact, Support, Privacy Policy `href` = origin + `data-site-path` (F) | all | Inspect the footer links | `https://www.delphi-me.com/contact-us` and so on. `target=_blank rel=noopener`, aria-label "(opens in new tab)" |
| Subpage hash links → homepage | `pathChrome()`: on non-home/non-HE paths every `a[href^="#"]` except `.dl-skip` becomes `origin + "/" + hash` (`#top` → `origin/`) (F) | contact, support, legal, other | On `/support`, click Proof in the nav | Goes to `https://www.delphi-me.com/#proof-eyebrow` |
| Footer heading "On this page" → "Explore" | same (F) | non-home | Load `/contact-us` | Footer column heading reads "Explore" |

Staging note: the staging domain `delphinium-marketing-staging.zohosites.com` has redirected to www since 2026-11-23, so the staging code paths (staging CRM ids, origin swap) can't be exercised on staging now.

## 13. Footer (6 features)

| Feature | Where | Paths | Test step | Expected |
|---|---|---|---|---|
| Footer logo → top | `a.dl-footer__logo[href="#top"]` inline SVG (F) | all | Click | `/`: top. Subpages: homepage |
| "On this page" section links | `#control-tower`, `#community-builder`, `#engagement-builder`, `#customers` (hidden on HE), `#proof-eyebrow`, **`#easy-to-deploy`** (only here) (F) | all | Click each | Scrolls to the section (or goes home from subpages) |
| Talk with us | Schedule a demo (`data-bookings-open`), Contact, Support, Privacy Policy (F) | all | Click | As in 4 and 12 |
| Social links | YouTube `@DelphiniumEngage`, LinkedIn company 78437190, Jared's LinkedIn (badge "J"), Facebook 1502817329972174, X `ProjDelphinium`; new tab, `rel=noreferrer`, aria-labels; LinkedIn icon via `<symbol id="dl-in">` sprite (F) | all | Click each | Correct profile in a new tab |
| © line | `.dl-footer__bottom` "© 2026 Delphinium" (F) | all | View | Present. **No EULA or Purchase agreement link in the footer** (SNIPPETS-V5 says there is; it's stale). EULA is linked only from the contact form SMS consent ("Terms") |
| Zoho badge space | footer bottom padding about 5.5rem; badge-hide CSS also exists in C | all | View the bottom of the page on mobile | No badge over the links |

## 14. Accessibility (10 features)

| Feature | Where | Paths | Test step | Expected |
|---|---|---|---|---|
| Skip link first | `a.dl-skip[href="#top"]` is the first focusable in H; visible on focus (C) | all | Load and press Tab | "Skip to main content" appears. Enter moves focus to the per-path `#top` (see 1) |
| Landmarks | `div.dl-top[role=banner]`, `nav` with labels "Audience", "Page sections", "Menu", "Footer page sections", social `ul[aria-label]`; `main.dl-home#top[tabindex=-1]`, `main.dl-sub[tabindex=-1]`, `footer.dl-footer`; Zoho's empty theme `main` hidden (C) | all | axe or the Lighthouse landmark audit | One visible main, one banner, all content in landmarks |
| Section labelling | every `section[aria-labelledby]` points to its h1/h2 (`hero-heading`, `case-heading`, `teach-heading`, `core-heading`, `cb-heading`, `mk-heading`, `eb-heading`, `logos-heading`, `videos-heading`, `proof-heading`, `how-heading`, `close-heading`) (H) | /, /highered | axe | No unlabelled regions. Single H1 (hero) |
| Focus-visible outlines | `outline:3px solid var(--dl-focus)` on links, buttons, Watch cards, segments, footer, modals (C) | all | Keyboard through the page | Clear ring everywhere |
| Reduced motion | `prefers-reduced-motion: reduce` → reveals shown at once, makeover shown at once (JS); marquee stopped, transitions off, spinner slowed, `scroll-behavior:auto!important` (C) | all | Turn on OS reduced motion | No animations. Content all visible |
| ARIA state | `aria-expanded` (Solutions, menu), `aria-pressed` (makeover), `aria-current` (audience), `aria-invalid` + `aria-describedby` (forms), `aria-haspopup`/`aria-controls` (research), `aria-live` status (contact) | all | Screen reader spot check | States announced |
| Decorative hiding | `aria-hidden` on icons, petals, clone logo list, warm-up host, sprite | all | axe | No duplicate logo names announced |
| Image alts | descriptive alts on product shots; logo alts are school names; video posters `alt=""` with an aria-label on the link | / | axe | No missing alt |
| `.visually-hidden` utility | (C) used by `#dl-contact-live` | all | | |
| Dialog a11y | see 8 | all | | |

## 15. Performance and loading (9 features)

| Feature | Where | Paths | Test step | Expected |
|---|---|---|---|---|
| Nothing heavy before `load` | Bookings iframe, YouTube warm-up, reCAPTCHA, Klenty all after `load` (so the SalesIQ bubble isn't delayed) (F, H) | all | Performance panel | `load` fires before any youtube.com/bookings iframes or recaptcha `api.js` |
| `dlIdle` / `dlJs` helpers | `dlJs(src,onload)` script injector, `dlIdle(fn,delay)` = setTimeout + requestIdleCallback (2 s timeout) (F, at the end of the support main) | all | Run `typeof dlJs` | `"function"` (used by the contact and support code) |
| `content-visibility` | `.dl-home>section:not(:first-child){content-visibility:auto;contain-intrinsic-size:auto 900px}` (C) | /, /highered | Lighthouse | Offscreen sections skipped. Anchors still land correctly (JS `scrollIntoView`) |
| Self-hosted fonts | 7 `/dl28-font-*.woff2` `@font-face` (C); Google Fonts links removed by the build | all | Network tab | No fonts.googleapis.com requests |
| Logo preload | `<link rel=preload as=image href="/dl28-logo-new.svg">` (H) | all | | |
| Assets on Zoho only | all `img` are `/dl28-*` (H); **except** Watch-card thumbnails from `img.youtube.com` in C (a hotlink the LIVE.md guardrail doesn't mention) | all | Run `$$('img').map(i=>i.src)` | All `www.delphi-me.com/dl28-*` |
| Lazy images | `loading="lazy"` on logos, posters and secondary shots | / | | |
| jQuery only on /support | see 7b | /support | Network tab on `/` | No jquery.min.js |
| reCAPTCHA only where used | see 7a | /contact-us, modal | Network tab on `/` | No recaptcha until the modal opens |

## 16. Favicon and Zoho chrome (4 features)

| Feature | Where | Paths | Test step | Expected |
|---|---|---|---|---|
| Favicon | `link rel=icon` svg `/dl28-favicon.svg`, png 32×32 `/dl28-favicon.png`, `apple-touch-icon` `/dl28-favicon.png` (H) | all | Tab icon | Delphinium mark |
| Zoho theme header and nav hidden | `.theme-header-topbar, [data-headercontainer], .theme-header, .theme-responsive-menu-area, .theme-navigation-and-icons{display:none!important}`, `.theme-skip-to-needed-content` hidden (C) | all | Load `/` | Only our bar |
| Zoho badge and "powered by" hide | multiple selector stacks (`.zs-poweredby`, `z-index:1000000` divs, `iframe[src*=zsad]`, …) (C). Note: SNIPPETS-V5 §3 says not to hide the badge with CSS, but these rules ship in the live CSS | all | Scroll to the bottom | No Zoho badge |
| Safety reset | low-specificity `vertical-align: baseline` on our img, button and a (C) | all | | |

## 17. Legal and other pages (4 features)

| Feature | Where | Paths | Test step | Expected |
|---|---|---|---|---|
| EULA | native Zoho body (`legal/eula.md`) inside the site nav and footer; neutralizer leaves it alone (Z, H, C) | /eula | Load | Text styled, links work, `#top` = `.theme-content-area` |
| Purchase agreement | same (`legal/purchase-agreement.md`) | /purchase-agreement | Load | Same |
| Privacy policy | same; class `dl-path-eula`; LIVE.md marks the page as **draft (not yet published)** while the footer, SMS consent and Klenty already reference it | /privacy-policy | Load | Check that it's published, otherwise the footer link 404s |
| `/schedule-jared` | hidden Zoho page with its own page Header/Footer instant redirect to the Schedule Jared 60 min booking (`pages/schedule-jared/`); referenced by the JSON-LD offer URL; Klenty excluded. Site-wide pack still applies → `dl-path-other` | /schedule-jared | Open it | Redirects to the Bookings page |

## 18. Size guardrails (3 features)

| Feature | Where | Test step | Expected |
|---|---|---|---|
| Header Code < 44,900 chars | publish script asserts this | `node -e "console.log(require('fs').readFileSync('…zoho-header.html','utf8').length)"` | < 44,900 (now 44,873) |
| Footer Code < 44,900 chars | same | same | < 44,900 (now 44,887). The builder output is over the cap (44,973), so `dist` is hand-minified |
| No `<title>`, no `noindex`, no hotlinks (hubfs, `raw.githubusercontent`) in the pack | builder checks | grep the pack | none (passes today) |

---

## Totals by area

| Area | Features |
|---|---|
| 1 Path detection / display | 9 |
| 2 Audience K-12 / HE | 8 |
| 3 Navigation | 11 |
| 4 CTAs / Bookings | 11 |
| 5 Video | 10 |
| 6 Interactive sections | 5 |
| 7 Forms (contact 9, support 4 rows) | 13 |
| 8 Dialog engine | 1 (6 checks) |
| 9 Tracking / analytics | 9 |
| 10 SalesIQ | 8 |
| 11 SEO | 11 |
| 12 Origin / link rewriting | 4 |
| 13 Footer | 6 |
| 14 Accessibility | 10 |
| 15 Performance | 9 |
| 16 Favicon / Zoho chrome | 4 |
| 17 Legal / other pages | 4 |
| 18 Size guardrails | 3 |
| **Total** | **136** |

## Fragile points for the redesign

1. **Single-IIFE failure cascade.** The page JS in Footer Code is one big IIFE. It runs: `js` class → fonts → origin → pathChrome → **HE swap** → navDrop → mobileMenu → anchorScroll → marquee → **reveals** → makeover → **video (`getElementById("dl-modal").querySelector` with no null check)**. If the HE swap can't find any of its 8 selectors or 6 K-12 video IDs, or `#dl-modal` is missing, it throws. Everything after it then dies. Because `.js .dl-reveal` starts hidden, **most of the page stays invisible**, and the nav dropdown and mobile menu stop working. A redesign that renames or removes `.dl-hero__lead`, `.dl-cover__upto`, `.dl-cover__num`, `.dl-proof__davis .dl-card__txt`, `.dl-proof__davis .dl-card__ctx`, `.dl-proof__davis .dl-card__num`, `#proof-study-heading`, `.dl-proof__study-punch` or any of the 6 swapped `data-youtube` IDs breaks `/highered`.
2. **Higher Ed copy lives in Custom CSS** (`--dl-he`). Rewriting the CSS for a redesign can silently delete the HE text and video map. The header inline script also reads it before paint.
3. **Watch-card thumbnails are CSS keyed on `data-youtube`.** A new video ID needs a new CSS rule. They are also `img.youtube.com` hotlinks.
4. **The homepage body is in Header Code, which has 27 characters left.** Adding a hero image or any new markup needs space freed first.
5. **The source is behind `dist`** (tracking, SalesIQ, Klenty, support page changes, renamed `dlYT`/`dlBk`). Rebuilding from source would regress live.
6. **Hero selectors:** the header script retitles the *first* `.dl-hero .dl-link`. The video warm-up picks the *first visible* `a[data-youtube]`. A new hero layout that adds another `.dl-link` before the Watch card would retitle the wrong element.
7. **`#dl-modal` must stay in Header Code, ahead of the legacy Home snippet's duplicate `id=dl-modal`.**
8. **Contact modal has no opener** in the live markup (only `?contact=thanks` on home and `dlOpenContact()`). On live, the moved form returns to `/contact-us?contact=thanks`, so the homepage thanks path is effectively staging-only.
9. **Stale docs:** SNIPPETS-V5 (Mux table, CRM hidden values, "EULA/Purchase agreement in footer bottom", "6 Schedule links", jQuery on every page) does not match live. Test against this inventory, not SNIPPETS.
10. **Privacy policy page** is still draft per LIVE.md, but it is linked from the footer and consent text and included in Klenty.
