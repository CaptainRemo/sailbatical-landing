# SailBatical – Google Ads landing page

Static landing page (vanilla HTML/CSS/JS + Bootstrap 5.3 via CDN). No build step.

```
index.html      markup, meta tags, JSON-LD (Organization, WebPage, TouristTrip + AggregateOffer, FAQPage)
css/styles.css  navy / beige / brass theme
js/i18n.js      German strings (English lives in index.html)
js/main.js      language switch, form validation, lead submit, gclid/UTM capture
```

Local preview: `python3 -m http.server 8765` → http://localhost:8765

## Before going live
1. **Form endpoint** – set `CONFIG.FORM_ENDPOINT` in `js/main.js` (Formspree, Make/Zapier webhook, CRM…). Until then the form runs in demo mode and sends nothing.
2. **Conversion tracking** – paste the gtag.js / GTM snippet in `<head>`, set `CONFIG.ADS_CONVERSION_SEND_TO`. The form also pushes `generate_lead` to `dataLayer`.
3. **URL** – canonical/hreflang assume `https://sailbatical.life/offshore-miles/`. Adjust if hosted elsewhere.
4. **Language** – English by default; German ad groups should link to `?lang=de`.
5. **Testimonial & prices** – copied from the main site seed data; confirm they are current.
6. **Photos** – Unsplash (free licence), hot-linked. The skipper and yacht images are stock, not Esperance; replace with own photos when available.
