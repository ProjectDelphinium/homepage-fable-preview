# Cutover checklist: keep every live feature

Scanned 2026-12-02 from the live site (www.delphi-me.com, read-only) and from the live pack on `origin/main` (`99ee710`).
The redesign changes layout and styles and adds the hero image. Everything below must still work after it.

- `source-feature-inventory.md`: all 136 features in 18 areas, each with where it lives, which pages, a test step and the expected result.
- `feature-probe.js`: an automated check that runs in the browser on any page (live, staging or a local mockup). On the live homepage it passes every check.

## How the site is built (why a homepage swap touches every page)

- The whole homepage body, the contact and support page bodies, and all the dialogs sit in the site-wide **Header Code** and **Footer Code**. Every page (`/`, `/highered`, `/contact-us`, `/support`, `/eula`, `/purchase-agreement`, `/privacy-policy`) loads all of it.
- A head script sets `html.dl-path-*` (`home`, `he`, `contact`, `support`, `eula`, `purchase`), and CSS shows only that page's part.
- So replacing the homepage means replacing Header Code, Footer Code and Custom CSS. Then every page needs retesting, not just the homepage.

## Risks to settle before building the cutover pack

1. **Build from the live pack, not the source file.** `zoho-sites/homepage-sites-v5.html` is behind what is live. These exist only in `zoho-sites/dist/` (hand-patched after the last build):
   - Klenty tracking
   - visit-source tracking: UTM capture into Bookings and the CRM contact form (`dlU` in session storage)
   - the SalesIQ control script
   - the support page's intro line, video link, required asterisks and browser validation

   The selector and hero mockups were built from the source file, so they lack these today (confirmed by the probe).
2. **No room left.** Header Code and Footer Code are each 44,889 of Zoho's 44,900-character cap. The new panels, the selector script and the hero image markup need room. Something has to move out (for example, CSS into Custom CSS).
3. **One script for the whole page.** A single missing element throws, and everything after it stops: the nav menu, the mobile menu and the scroll reveals. Since reveal blocks start hidden, most of the page then stays invisible. Higher Ed's copy swap needs 8 specific elements and 6 K-12 video IDs.
4. **Higher Ed copy and the video swap live in Custom CSS** (the `--dl-he` variable). A CSS rewrite can delete them silently.
5. **Hero selectors go by position.** One script retitles the first `.dl-link` in the hero, and the video warm-up uses the first visible video link. The new hero must keep the Watch card as the first link.

## What to test (all pages, desktop and phone)

| Area | Test | Expected (as live today) |
|---|---|---|
| Page detection | Load each page | `html` gets the right `dl-path-*` class; only that page's body shows |
| Audience switch | Click K-12 / Higher Ed (top bar and mobile menu) | Goes to `/` or `/highered`; the current one is marked; choice saved as `localStorage.dlA` |
| Higher Ed page | Open `/highered` | Logos, videos and family lines hidden; Higher Ed proof card (47 / 64 / 67 / 65); Higher Ed title, description, canonical and OG |
| Top nav | Solutions | Opens on click, Escape closes; Control Tower, Community Builder and Engagement Builder jump to their sections (and now pick their tab) |
| Top nav | In Their Own Words, Proof | Jump to `#customers` and `#proof-eyebrow`; "In Their Own Words" hidden on Higher Ed |
| Subpage nav | Nav and footer links on `/contact-us` etc. | Go to `https://www.delphi-me.com/#…` on the homepage |
| Mobile menu | Hamburger at phone width | Audience switch, 3 products, In Their Own Words, Proof; a link closes the menu and scrolls |
| Schedule a demo | Every button (11 on home, plus footer and research dialog) | Opens the Bookings dialog (not a new tab); focus moves to Close; page scroll locks; Escape closes and returns focus |
| Booking tracking | Open Bookings | Frame URL carries `dl_audience`, `landing_page` and `utm_*`. Test with `?utm_source=test` |
| Videos | Watch card and the 9 YouTube links | Open in the video dialog; Escape closes; the video stops |
| Makeover | Canvas / Canvas + Delphinium | Toggles the view; `aria-pressed` switches |
| Logos | Pause logos | Stops and starts the scrolling logos |
| Research | Read the research | Dialog with 7 or more citation links; its Schedule button swaps to Bookings |
| Contact form `/contact-us` | Look only, don't submit | Fields, reCAPTCHA, hidden UTM fields (`CONTACTCF13`–`19`), lead source |
| Contact thank-you | `/contact-us?contact=thanks` | "Thanks for reaching out."; the query is removed from the URL |
| Support form `/support` | Look only, don't submit | Fields, Zoho captcha with reload, 5 attachments, return to `?ticket=thanks` |
| Support thank-you | `/support?ticket=thanks` | "Thanks. Your ticket was sent." |
| Legal pages | `/eula`, `/purchase-agreement`, `/privacy-policy` | Text shows; homepage hidden |
| Chat | Every page | SalesIQ "Hi! I'm Delphi" bubble and button |
| Tracking | Page source / network | Klenty `klenty_track.js` (not on `/support`, skipped when the browser sends Global Privacy Control); CRM form analytics; no HubSpot or Google Analytics |
| SEO | Each page | Per-page title, description, canonical, OG and Twitter tags with `dl28-og-default.jpg`; JSON-LD (Organization, WebSite, SoftwareApplication); no FAQPage |
| Accessibility | Keyboard | Skip link to `#top`; one `main`; dialogs trap and return focus; reduced motion respected |
| Footer | Every page | Explore links, Schedule, Contact, Support, Privacy Policy, 5 social links, © year |
| Assets | Network | Images from `/dl28-*` on Zoho only; no hotlinks; favicon `dl28-favicon` |
| Layout | Phone, tablet, desktop | No sideways scrolling; logo and hero intact |
| Other | `/home`, a bad URL | `/home` redirects to the home page (canonical `/`); unknown paths return a 404 |

## Things noticed on live (not changes, just facts to know)

- **The saved audience carries over.** After someone visits `/highered`, a later visit straight to `/` still tags their booking `dl_audience: Higher Ed`, until they click K-12. Seen on live today.
- **No opener for the contact dialog** on the homepage. It is reached only through `?contact=thanks` on staging.
- **Privacy policy.** `/privacy-policy` is live and linked from the footer, but `zoho-sites/LIVE.md` doesn't list it.
- **Staging redirects.** The staging domain now redirects to www, so staging-only code paths can't be tested there.

## Running the probe

On a local mockup (served by `repo-static`), in the browser console:

```js
await eval(await (await fetch('/design-loop/2026-12-02-cutover/feature-probe.js')).text())
```

On the live site or staging, paste the file's contents into the console. It returns `{ pass, fail, results }`. It opens and closes menus and the booking dialog, but never submits a form or books a time.

## The cutover pack (built from the live pack)

Risks 1 and 2 are now handled. `build-pack.cjs` starts from the live pack on `origin/main` (so Klenty, visit-source tracking, SalesIQ control and the support tweaks are all kept) and adds the product selector panels and the hero image on top.

```powershell
node design-loop/2026-12-02-cutover/build-pack.cjs
```

It writes `design-loop/2026-12-02-cutover/pack/` and both previews, and stops with an error if Header or Footer Code goes over 44,900 characters.

| Paste or upload | File | Size today |
|---|---|---|
| Header Code | `pack/header.html` | 43,162 / 44,900 |
| Footer Code | `pack/footer.html` | 27,184 / 44,900 |
| Custom CSS | `pack/custom.css` | 143,664 |
| Zoho Files upload | `pack/dl28-site-v6.js` | 23,836 |
| Zoho Files upload | `pack/assets/dl28-hero-teacher-k12.jpg`, `dl28-hero-teacher-he.jpg` | |

To make room, the pack moves:
- the big page script out of Footer Code into `/dl28-site-v6.js` (with the selector script added)
- the SalesIQ control, SalesIQ widget, Klenty and the JSON-LD from Header Code to the start of Footer Code
- the small header `<style>` into Custom CSS

**Test before cutover (Jared or Web Design):** upload `dl28-site-v6.js` to Zoho Files and open `https://www.delphi-me.com/dl28-site-v6.js` in a browser. It must return the script text (not a download page or a 404). If Zoho won't serve `.js`, the script needs another home, and the "everything on Zoho" rule needs a decision.

**Order on the day:** upload the JS and the two images first, confirm each URL loads, then paste Custom CSS, Header Code and Footer Code, publish, and run the probe on every page in the table above.

## Previews

- With the hero (classroom photo): http://localhost:8812/design-loop/2026-12-02-hero-image/index.html
- Without the hero: http://localhost:8812/design-loop/2026-12-02-product-selector/index.html
- Open them through the local server (`repo-static`), not as files from disk: from disk, YouTube shows Error 153 and the chat bot does not load.
- Higher Ed: add `?highered` (the booking then tags `dl_audience: Higher Ed`, as on live)
- Other pages: `?page=contact-us`, `?page=support`, and so on

Probe result on the previews (2026-12-02): K-12 63 passed, Higher Ed 61, contact 51, support 44. The only misses are expected locally: the canonical tag (Zoho page settings add it) and Klenty (it only loads on real site paths). Checked by hand too: booking dialog and its audience tag, Solutions and phone menu links opening the right tab, sticky tab bar, Makeover toggle, no sideways scrolling at phone width, and panel layout within 1px of live.

## Deployed 2026-12-02

Published to www.delphi-me.com from commit `b5565f8` (Claude, at Jared's request, through Zoho Sites in Jared's Chrome).
- Zoho Files: `dl28-site-v6.js` (served as `text/javascript`), `dl28-hero-teacher-k12.jpg`, `dl28-hero-teacher-he.jpg`.
- Custom CSS, Header Code and Footer Code saved and read back exactly; the code replaced matched `99ee710` exactly, so rolling back means pasting `zoho-sites/dist/` from `99ee710` and publishing.
- Probe on live: `/` 66 passed, `/highered` 64, `/contact-us` 54, `/support` 46 (Klenty skipped there by design). Legal pages, both thank-you pages, booking UTM and audience tags (clean session), phone menu into a tab, and no sideways scrolling all checked.
- Seen in the console: Zoho's own theme `header.js` throws on scroll (it can't find the hidden theme header). Our code doesn't touch it, and nothing on the page is affected. Not checked whether it also happened before the cutover.
