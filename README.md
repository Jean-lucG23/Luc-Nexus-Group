# Luc Nexus Group Website

Upload the CONTENTS of this folder to public_html (not the folder itself). Keep `assets/` beside the HTML files.

- assets/luc-nexus-logo-transparent.png: logo (unchanged)
- assets/email-logo.png: small logo used in the confirmation email (must be uploaded)
- assets/site.js: scroll animations, 3D effects, services chip-rail follow
- assets/depth.css: 3D depth styling (must be uploaded, every page links to it)

Pages: index, about, services, process, contact, privacy-policy, terms, 404.

## Confirmation email (Netlify Function)
- Code: netlify/functions/send-confirmation.js (uses nodemailer, listed in package.json). The site is on Netlify, which does not run PHP.
- Set these in Netlify > Site configuration > Environment variables, then redeploy: SMTP_PASS (mailbox password, required), SMTP_HOST (your mailbox provider's outgoing server, e.g. mail.lucnexusgroup.com), SMTP_PORT (465 or 587), SMTP_USER (support@lucnexusgroup.com). Never put the password in a file in this repository.
- Test: open https://lucnexusgroup.com/.netlify/functions/send-confirmation?test=1 (sends a test to support@ and shows the mail server's answer).
- If a visitor email fails, press F12 > Console on the contact page: "Confirmation email not sent" shows the reason; Netlify > Logs > Functions has details.
- Keep SPF/DKIM enabled for lucnexusgroup.com so the email lands in the inbox, not spam.
- Formspree still receives and notifies you exactly as before; the confirmation is an extra step.

## Update 13 Nov 2026
- New: speed-test.html, assets/consent.js (cookie consent, Google Consent Mode), assets/forms.js (form spam protection + booking calendar), assets/hero-logo.*, .htaccess (HTTPS, security headers, caching, 404).
- Upload everything, keeping the assets/ folder. .htaccess is a hidden file: enable "show hidden files" in your file manager.
- send-confirmation.php: optionally set TOKEN_SECRET (top of file) to any long random string.
- Booking is request-based: visitors pick a slot and you confirm. Edit hours in assets/forms.js (search 9;h<17).

## Update 14 Nov 2026
- Counters (home page): count 0 -> target every time they scroll into view, all over the same 1.8 s (`CDUR` in assets/site.js).
- About page: logo border removed, edges blended into the page with a soft glow.
- Forms (assets/forms.js): confirmation email now shows the visitor's real country; each submission gets a fresh single-use token; booking slot fields clear after a booking; country dropdown resets to South Africa.
- Contact page: labels linked to their fields, single `<h1>`.
- New small logos: assets/logo-96.webp (nav/footer) and assets/logo-640.webp (About). Upload both. The PNG stays for the favicon, social preview and structured data.
- send-confirmation.php: TOKEN_SECRET is now set. Keep this file private; changing the value only invalidates tokens already issued.
- .htaccess: added a Content-Security-Policy. It allows only this site, Google Analytics/Tag Manager, Formspree, Cloudflare speed test and Font Awesome (cdnjs). If you ever add a new external service (maps, chat widget, fonts, video), add its address to the matching directive, or it will be blocked. To trial a change safely, rename the header to Content-Security-Policy-Report-Only.
- site.js and forms.js links carry ?v=20261114. Change that number whenever you edit those files so visitors get the new version straight away.

## Favicon (Google search icon)
- New: favicon.ico, favicon-48.png, favicon-96.png, favicon-192.png, apple-touch-icon.png. Upload all five to the ROOT (public_html), beside index.html, not inside assets/.
- Every page now links them. After uploading, check https://lucnexusgroup.com/favicon.ico opens, then request indexing of the home page in Google Search Console.

## Update 5 Dec 2026: Website Design & Development service
- New service added (7th service): services.html (new #web-design card + chip), index.html (banner under the services grid + "I need a website" finder button), contact.html (new dropdown option), process.html (new FAQ + FAQ schema), about.html (extra paragraph).
- New file: assets/ill-web.svg (illustration). Upload it with the rest.
- netlify/functions/send-confirmation.js: "Website Design & Development" added to the SERVICES list. Redeploy so the confirmation email names the service instead of "Not specified".
- Wording of the "What this can include" list on the services page is a draft: edit it to match exactly what you offer.

## Update 6 Dec 2026: Luc Nexus Web Studio (additional service, own page)
- Website design is now an ADDITIONAL service called "Luc Nexus Web Studio" (service name: "Web Studio: Website Design & Digital Presence"), no longer one of the core services. Services page is back to six core services plus an "Additional Service" banner linking to the new page.
- New: web-design.html, assets/web.css (page styles), assets/web-hero.svg, assets/web-stack.svg, assets/web-secure.svg. Upload all of them.
- Changed: services.html (card/chip removed, banner added), index.html (banner + finder button now open web-design.html), assets/site.js (finder supports data-href; version query ?v=20261114 should be bumped), contact.html (dropdown option renamed), process.html (FAQ), about.html, sitemap.xml, netlify/functions/send-confirmation.js (service name; redeploy), and a "Web Studio" link in every page's menu and footer.
- Claims to check before publishing: the "53% of mobile visits abandoned after 3 seconds" figure is a widely quoted Google study; the "5+ years" matches your About page. The load-time bar is labelled illustrative.
