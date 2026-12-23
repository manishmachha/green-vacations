# API

Base path `/api/v1`. Health: `/healthz` (liveness), `/api/health` (database).

Success: `{ "success": true, "message": "...", "data": ..., "timestamp": "..." }`
Error: `{ "success": false, "error": { "code": "...", "status": 400, "message": "...", "details": [] }, "timestamp": "...", "path": "..." }`
Lists return `data: { items, pagination: { page, pageSize, totalRecords, totalPages } }`.

Send `Authorization: Bearer <token>` where sign-in is required. Rate limits per IP: 600 requests a minute overall, 30 sign-in attempts and 15 form submissions per 15 minutes.

## Public

| Route | Purpose |
| ----- | ------- |
| `POST /auth/register`, `/auth/login`, `/auth/admin/login`, `/auth/forgot-password`, `/auth/reset-password`; `GET /auth/me` | Accounts |
| `GET /destinations`, `/destinations/countries`, `/destinations/index`, `/destinations/:slug` | Destinations; `index` is every active destination in brief |
| `GET /products` (filters include `category`, `theme`, `style`), `/products/filters`, `/featured`, `/trending`, `/popular`, `/recommended`, `/:slug`, `/:slug/related` | Packages |
| `GET /products/:slug/reviews`; `PUT`, `DELETE /products/:slug/reviews/mine` (signed in); `GET /reviews/featured` | Reviews |
| `GET /offerings`, `/offerings/showcase`, `/offerings/:slug` | Events, MICE, charters |
| `GET /gallery`, `/gallery/filters` | Gallery |
| `GET /cms/home`, `/menus`, `/settings`, `/collections`, `/collections/:slug`, `/pages/:slug` | Content |
| `GET /categories`, `/offers`, `/itineraries/featured`, `/search`, `/media/:id/file` | Catalogue and media |
| `POST /enquiries` | Any enquiry; returns `{ reference }` |

`POST /enquiries` fields: `type` (`package`, `custom`, `contact`, `event`, `mice`, `charter`), `name`, `email`, `phone`, `message`, and as relevant `productId`, `offeringId`, `destinationId`, `destinationText`, `departureLocation`, `travelDate`, `returnDate`, `preferredDate`, `adults`, `children`, `guestCount`, `budgetRange`, `preferredLocation`, `company`, `subject`, `department`. `website` is a hidden spam trap and must stay empty.

## Signed-in customer

- `POST /bookings` `{ productId, travelDate, adults, children, travellerNames, contactName, contactEmail, contactPhone, specialRequests }`, `GET /bookings`, `GET /bookings/:reference`, `PATCH /bookings/:reference/cancel`
- `/users/me`: profile, password, favourites, viewed and search history

## Admin (`/admin`, permission checked on every route)

| Base | Actions | Permission |
| ---- | ------- | ---------- |
| `/dashboard` | summary | `dashboard.view` |
| `/enquiries` | list, `assignees`, detail with history and emails, `PATCH` status, department, assignee, notes; delete | `enquiries.manage` |
| `/bookings` | list, detail with allowed next states, `PATCH` status and notes | `bookings.manage` |
| `/reviews` | list, `PATCH :id/status`, `PATCH :id/featured`, delete | `reviews.manage` |
| `/mail` | overview, `PUT routing`, `outbox`, `POST outbox/retry`, `outbox/:id/retry`, `test` | `admins.manage` |
| `/destinations`, `/products`, `/itineraries`, `/categories`, `/offers` | create, read, update, delete | matching `*.manage` |
| `/offerings` | services and `/showcase` photos | `offerings.manage` |
| `/cms` | `banners`, `sections` (+ `order`), `pages`, `collections`, `menu-items`, `settings` | `cms.manage` |
| `/gallery`, `/media` | photos, gallery categories, uploads | `media.manage` |
| `/customers` | list, detail, activate | `users.manage` |
| `/staff`, `/notifications` | staff accounts, alert preferences and test | `admins.manage` |
| `/monitoring` | `overview`, `breakdown`, `requests`, `health` | `monitoring.view` |
