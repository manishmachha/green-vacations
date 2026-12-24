# Database

MySQL 8.4, InnoDB, utf8mb4. Migrations in `backend/src/database/migrations` run in order at start and are recorded in `schema_migrations`.

## Tables

| Area       | Tables                                                                                                                                                     |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Access     | `users`, `roles`, `permissions`, `role_permissions`, `password_reset_tokens`                                                                               |
| Catalogue  | `destinations`, `products` (packages), `product_images`, `product_categories`, `categories`, `itineraries`, `itinerary_days`, `offers`, `offer_products`   |
| Services   | `service_offerings` and `showcase_items` (module `events`, `mice` or `charters`)                                                                           |
| Requests   | `enquiries`, `enquiry_events`, `bookings`, `booking_events`, `reviews`, `email_outbox`                                                                     |
| Content    | `cms_banners`, `cms_sections`, `cms_pages`, `cms_menu_items`, `cms_collections`, `cms_collection_products`, `gallery_categories`, `gallery_items`, `media`, `site_settings` |
| Customers  | `favorites`, `user_activity`                                                                                                                               |
| Operations | `admin_activity_log`, `api_request_log`, `system_health_log`                                                                                               |

Packages are the `products` table (name inherited from the codebase). `site_settings` holds contact details, social links, the announcement bar, `showPrices`, currency and email routing.

## Key relationships

- A package belongs to one destination; a destination with packages cannot be deleted.
- `enquiries` may reference a package, service, destination, customer and assigned staff member. History is in `enquiry_events`.
- `bookings` keep a copy of the title and price at request time, so later catalogue edits do not rewrite them.
- `email_outbox.related_type` / `related_id` link each message to its enquiry or booking.
- `reviews` are unique per package and customer. `enquiries.reference` and `bookings.reference` are unique.

## Migration 008 (Green Vacations)

Additive: destination region, focal point, best time, order and SEO fields; package focal point and SEO; charters module; enquiry reference, department, destination, travellers split and assignee; booking review states; review moderation and featuring; CMS page header fields; new `enquiry_events`, `booking_events`, `email_outbox`, `gallery_categories`, `gallery_items`. Existing rows are carried forward (`pending` bookings become `requested`; old enquiries get a reference).

### Rollback

`migrations/rollback/008_down.sql` is run by hand and **deletes the data in the new tables and columns**. Back up first:

```bash
mysqldump --single-transaction -h HOST -u USER -p DATABASE > before-rollback.sql
```

Then run the rollback file and delete the `008` row from `schema_migrations`. Do not start a server containing migration 008 against that database unless you want it applied again.

## Migration 009 (catalogue styles)

Additive: `categories.type` gains `style` (holiday categories, themes and travel styles share the table); `gallery_items` gains `credit` and `source_url` for photos that must name their author. Both are cleared when an administrator replaces the picture. `rollback/009_down.sql` removes style terms and the two columns.

## Migration 010 (focus places)

Additive: `destinations` gains `focus_rank`, the order of the places that open the Destinations and Holidays pages (empty for all others). `rollback/010_down.sql` removes it.

## Starter content

One-time seeds run at start, each inside a transaction and recorded in `site_settings`:

- **Starter content** (`starter_content_seeded`).
- **Catalogue expansion** (`catalogue_v3`): 18 countries, 125 destinations, eight packages and gallery photos each, themes, styles, Indian celebrations and home page blocks.

The expansion adds what is missing, including to a catalogue that an earlier version half filled. It replaces only pictures the seeds placed (Unsplash or Wikimedia addresses), so uploaded pictures are kept. It renames the six country-wide destinations (for example Switzerland to Swiss Grand Circle) only if their names are unchanged. It waits, and logs `Catalogue expansion postponed`, if the photo list in `seeds/content/photos.json` does not cover every destination. Picture addresses are limited to 500 characters by the schema.

A third step (`stories_v1`) adds page information to services, destinations, packages and pages. It writes only where the seeded text is untouched or empty, and runs on each start until the catalogue expansion has completed.

A fourth step (`focus_places_v1`) adds Paris, Europe by Rail, Turkey, an African safari, Masai Mara and Kenya to an expanded catalogue and ranks them, with Switzerland and Dubai, in `destinations.focus_rank`. Ranked places open the Destinations and Holidays pages; change the order under Destinations in the admin portal.

A fifth step (`extra_places_v1`) adds Gstaad and Ajman.

## Indexes and queries

| Query                              | Index                                                                  |
| ---------------------------------- | ---------------------------------------------------------------------- |
| Enquiry inbox filters              | `(status, created_at)`, `(type, created_at)`, `(department, status, created_at)`, `(assigned_to, status)` |
| Booking list                       | `(status, created_at)`, `(user_id, created_at)`, `(created_at)`        |
| Email queue worker                 | `(status, next_attempt_at)`                                            |
| Destinations by region             | `(is_active, region, sort_order)`                                      |
| Package listing                    | `(status, created_at)`, `(destination_id)`, `(price)`, `(duration_days)` |
| Gallery by category or destination | `(category_id, is_active, sort_order)`, `(destination_id, is_active, sort_order)` |
| Reviews                            | `(product_id, status, created_at)`, `(status, is_featured, created_at)` |

`EXPLAIN` on the main listings shows these indexes in use with the starter data. Re-check once real volumes exist. Lists are paginated, writes spanning tables use transactions, and public price, settings and permission lookups are briefly cached in memory.
