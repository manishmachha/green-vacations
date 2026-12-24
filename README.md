# Green Vacations

Website and CMS for Green Vacations: holidays, events, MICE and private charters.

| Layer    | Technology                                                               |
| -------- | ------------------------------------------------------------------------ |
| Frontend | Angular 22 (standalone components, signals, lazy routes), Tailwind CSS 4 |
| Backend  | Node.js 22, Express 5, TypeScript, REST API under `/api/v1`              |
| Database | MySQL 8.4 (`mysql2`), SQL migrations applied on start                    |
| Auth     | JWT bearer tokens, bcrypt, role-based access control                     |

Further reading: [business rules](business.md), [engineering standards](rules.md), [database](docs/database.md), [API](docs/api.md), [operations: CMS, email, workflows, deployment](docs/operations.md).

## Architecture

One Node.js app. Express (`backend/`) serves the REST API, `/sitemap.xml`, `/robots.txt` and the built Angular app (`dist/greenvacations/browser`). Each page is sent with its own title, description, social tags and structured data; unknown pages return 404, and account and admin pages are `noindex`.

```text
backend/src/
  config/        environment configuration (the only place that reads process.env)
  core/          exceptions, middleware, response envelope, mail, notifications, SEO
  database/      connection pool, migrations (*.sql, rollback/), starter content
  modules/<name> routes -> controller -> service -> repository (+ validator)
  cli/           create-admin
src/app/
  core/          auth, guards, interceptors, API services, models
  shared/        components, directives, pipes, services
  layout/        public, auth and admin shells
  features/      home, holidays, destinations, packages, booking, services (events, MICE, charters),
                 plan, gallery, pages, offers, feeds, account, authentication, admin
```

Design tokens and shared classes (buttons, fields, cards, section spacing) are at the top of `src/styles.css`.

## Local development

You need Node 22+ and MySQL 8.x.

```bash
docker run -d --name greenvacations-mysql -p 3308:3306 -e MYSQL_ROOT_PASSWORD=change-me-too -e MYSQL_DATABASE=greenvacations -e MYSQL_USER=greenvacations -e MYSQL_PASSWORD=change-me mysql:8.4
```

```bash
cp .env.example .env
```

Choose your own passwords in that command. Set `DB_PORT=3308`, `DB_PASSWORD` (the same as `MYSQL_PASSWORD`), `JWT_SECRET`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`, then:

```bash
npm install
```

Build and run as production does (http://localhost:3000, or your `PORT`):

```bash
npm run build && npm start
```

For live reload, run these in three terminals, then open http://localhost:4200. `ng serve` is only the frontend: `proxy.conf.mjs` sends `/api` to the backend on the `PORT` in `.env` (3000 if unset), so the backend must be running too. Restart `ng serve` after changing either file.

```bash
npm run dev:server:compile
```

```bash
npm run dev:server
```

```bash
npm run dev:client
```

The server reads `index.html` once at start, so restart it after `ng build`.

On first start the server applies migrations, creates the Super Admin, and loads starter content once: 125 destinations with eight packages and photos each (Paris, Switzerland, European rail, Turkey, Dubai, Kenya and African safaris lead the Destinations and Holidays pages), Indian celebration, MICE and charter services, pages and gallery. Set `SEED_SAMPLE_DATA=false` to start empty. **Prices and itineraries are illustrative destination photos are hot-linked from Wikimedia Commons (credited in the photo viewer) and other photos from Unsplash; review them before launch.**

## Environment variables

All are listed with comments in [.env.example](.env.example). Required in production: `JWT_SECRET` (32+ characters), `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `APP_URL`, plus the database variables (injected by GoDaddy). Email needs `RESEND_API_KEY` or `SMTP_*`; see [operations](docs/operations.md#email). Quote any value containing `#` or spaces, or it is cut short.

## Administrator account

The portal is at `/admin`. There is no default password.

- **First start:** the account is created from `ADMIN_EMAIL` / `ADMIN_PASSWORD`. Changing `ADMIN_PASSWORD` later has no effect.
- **Create or reset from a terminal** (with the same `DB_*` settings as the server). Passwords need 8+ characters with a letter and a number:

```bash
npm run admin:create
```

- **On hosting without a shell:** set `ADMIN_EMAIL`, `ADMIN_PASSWORD` and set `ADMIN_FORCE_RESET` to a new value, then restart. The account is created or reset once per value. Remove the variable afterwards.

## Testing

No automated unit tests (rules.md section 17). Before a release run `npm run build`, then check by hand: sign-in and permissions, enquiry, booking and review flows, price visibility, admin saves, and layouts at 1920, 1440, 1280, 768, 430 and 375 px.
