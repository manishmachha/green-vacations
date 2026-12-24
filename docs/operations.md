# Operations

## CMS

Admin portal at `/admin`.

| To change | Where |
| --------- | ----- |
| Home page blocks: add, remove, reorder, show or hide, headings, text, images, featured destinations and packages | Content & settings, Home sections |
| Hero slides and promotional banners | Content & settings, Banners (placement `hero` or `promo`) |
| About, Contact, Events, MICE, Charters and other page headers and text; Privacy; Terms; SEO text | Content & settings, Pages |
| Header and footer links | Content & settings, Menus |
| Contact details, social links, announcement bar, **show prices** | Content & settings, Site settings |
| Destinations, packages, day-by-day itineraries, categories, themes, styles, offers | Holidays group |
| Event, MICE and charter services and their photos | Events, MICE, Charters |
| Which places open Destinations and Holidays | Holidays group, Destinations, "Focus order" (1 is first; blank for other places) |
| Gallery photos and categories; uploaded files | Gallery, Media files |
| Video moments and video banners | Paste an `.mp4` address as the video or banner image; files in `public/videos` are served from `/videos/...` |
| Enquiries, booking requests, reviews | Requests group |
| Email routing and queue; which alerts are sent | Email delivery, Error alerts |

Home page blocks include a moving destination strip, a month-by-month season finder (it reads each destination's "best time" text, for example "October to March"), themes, and video moments. Hero slides show in the order set on Banners; holiday and travel slides come first.

The longer information on each page is simple HTML that you can edit:

| Where it shows | Where to edit |
| --- | --- |
| Holidays, Destinations, Events, MICE, Charters, Gallery, About, Contact, Plan my trip | Content & settings, Pages, "content" |
| An Event, MICE or Charter service page | Events, MICE or Charters, "Full description" |
| Things to see, Know before you go, questions | Destinations, "Description" |
| "Good to know" on a package | Packages, travel information (one point per line) |

A `<h2>` heading followed by `<ul>` shows as cards, `<ol>` as numbered steps, `<ul class="ticks">` as a ticked list, and `<details><summary>Question</summary><p>Answer</p></details>` as a question that opens. Visa, entry and fare notes change often; review them before launch and then regularly.

Inner pages reuse three home page blocks, so editing them once updates every page: "How it works" (the numbered journey), "Why choose us" (About page) and the closing call to action.

Hidden surprises for visitors: typing `holi`, `diwali` or `namaste`, the Konami code, tapping the logo five times, and the diya in the footer. Motion stops for visitors who ask their device to reduce it.

Keep the built-in page slugs (`home`, `holidays`, `destinations`, `events`, `mice`, `charters`, `gallery`, `plan-my-trip`, `about-us`, `contact-us`, `privacy-policy`, `terms`): the site looks them up by name. `refund-policy` is seeded as a draft.

### Roles

| Role | Access |
| ---- | ------ |
| Super Admin | everything, including staff, roles and email |
| Administrator | everything except staff and roles |
| Content Manager, Product Manager, Marketing Manager | their own content areas |
| Customer | own account, enquiries, booking requests, reviews |

## Enquiry workflow

1. The form is validated in the browser and again on the server.
2. The record is saved with a reference (`GV-E-...`) and a department, together with an acknowledgement and a team notification in the email queue.
3. Staff assign it and move it through `new`, `in_progress`, `resolved`, `closed`. Changes are kept in its history.

The same email, type and message within 10 minutes returns the original reference.

Department: a destination in India is `domestic`, in Europe `europe`, elsewhere `international`; events, MICE, charters and general contact are `general`.

## Booking request workflow

Customers need an account. A request (`GV-B-...`) is priced on the server and starts as `requested`.

| From | May move to |
| ---- | ----------- |
| requested | under review, confirmed, cancelled |
| under review | requested, confirmed, cancelled |
| confirmed | completed, cancelled |
| cancelled | under review |
| completed | (final) |

Nothing is paid online and nothing is confirmed until staff set `confirmed`.

## Email

Messages are written to `email_outbox` and then sent, so a mail failure never loses a request. A failed send is retried after 1, 5, 30 and 120 minutes; after five attempts it is `failed` and can be sent again from the portal. With no transport configured, messages are marked `skipped` with the reason.

Set **one** transport on the server:

1. **Resend** (recommended on GoDaddy Node hosting, which blocks outbound SMTP): create an account, verify `greenvacations.co` by adding the DNS records Resend shows, then set `RESEND_API_KEY`.
2. **SMTP** (only where outbound SMTP is allowed): `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`; `MAIL_FROM` must be the signed-in mailbox.

Then send a test from Admin, Email delivery, and use **Send all again** for anything that was skipped. The domain currently publishes SPF with `-all`, so a new sending service must be added to SPF/DKIM or its mail will be rejected. Edit DNS carefully: the live site and mailboxes depend on it. Never commit keys or passwords.

## Alerts and monitoring

Errors, health problems, sign-ups, enquiries and a daily digest (about 08:00 IST) go to the alerts mailbox; switch individual emails off under Error alerts. System monitoring shows request volumes, failures, response times and database health for `MONITOR_RETENTION_DAYS` (30).

## Integrations

- **WhatsApp** button uses the number in Site settings. **Google Maps** links open from the Contact page. No API keys are needed.
- **Google Fonts** (Manrope, Marcellus) load from Google; starter photos load from Wikimedia Commons and Unsplash. Upload your own images to replace them.

## Deployment (GoDaddy Node.js hosting)

Status: **not yet deployed.** The domain `greenvacations.co` currently serves a separate, older website; changing its DNS or hosting replaces that site.

The platform installs `dependencies`, runs `npm run build`, then `npm start` on Node 22, and provides `PORT` and the `DB_*` variables. Only outbound ports 80 and 443 are open, so email must go through Resend (SMTP will not connect). The database connection uses TLS; if startup reports a certificate error, set the secret `DB_SSL=no-verify`. Preview and published copies **share one database**, so starting a preview applies migrations to live data.

1. In Node.js Hosting, choose **Connect GitHub**, pick `manishmachha/green-vacations`, branch `main`, and import.
2. Set secrets: `JWT_SECRET` (32+ characters), `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `APP_URL`, `RESEND_API_KEY`, then restart.
3. Verify on the preview address: `/api/health`, admin sign-in, one enquiry and its email, then `/sitemap.xml`.
4. Publish when the preview is approved, then connect the domain. TLS is provided by the platform.

For later releases, push to GitHub, use **Pull from GitHub**, check the preview and publish. Logs, with the app ID from `gddy hosting app list --app-type NODEJS`:

```bash
gddy hosting log list --app-id APP_ID --variant PREVIEW
```

Uploads are stored in the database because `/app` is replaced on every deploy. Back up the database before each release that adds a migration.

## Before launch

- Confirm the phone number, address, hours and WhatsApp number.
- Replace illustrative prices, itineraries and stock photos.
- Have the Privacy Policy and Terms reviewed.
- Turn on automatic renewal for the domain (currently off; expires 8 January 2028).
