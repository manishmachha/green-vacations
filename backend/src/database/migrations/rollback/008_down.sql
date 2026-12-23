-- Reverses 008_green_vacations.sql. NOT run automatically.
-- WARNING: drops the tables and columns added in 008 together with their data
-- (gallery, outbox, enquiry/booking history). Take a backup first:
--   mysqldump --single-transaction --routines <database> > before-rollback.sql
-- Widened ENUMs for service modules and the VARCHAR section_type are left in place:
-- earlier code ignores the extra values, and narrowing them would delete content.

DROP TABLE IF EXISTS gallery_items;
DROP TABLE IF EXISTS gallery_categories;
DROP TABLE IF EXISTS email_outbox;
DROP TABLE IF EXISTS booking_events;
DROP TABLE IF EXISTS enquiry_events;

ALTER TABLE cms_pages DROP COLUMN eyebrow, DROP COLUMN subtitle, DROP COLUMN hero_image_url, DROP COLUMN hero_focal;

UPDATE reviews SET status = 'hidden' WHERE status IN ('pending', 'rejected');
ALTER TABLE reviews
  DROP INDEX idx_reviews_featured,
  DROP COLUMN is_featured,
  MODIFY status ENUM('published', 'hidden') NOT NULL DEFAULT 'published';

ALTER TABLE bookings
  MODIFY status ENUM('pending', 'requested', 'under_review', 'confirmed', 'cancelled', 'completed') NOT NULL DEFAULT 'pending';
UPDATE bookings SET status = 'pending' WHERE status IN ('requested', 'under_review');
ALTER TABLE bookings
  MODIFY status ENUM('pending', 'confirmed', 'cancelled', 'completed') NOT NULL DEFAULT 'pending',
  DROP INDEX idx_bookings_created,
  DROP COLUMN adults, DROP COLUMN children, DROP COLUMN traveller_names, DROP COLUMN currency;

ALTER TABLE enquiries DROP FOREIGN KEY fk_enquiries_destination, DROP FOREIGN KEY fk_enquiries_assignee;
UPDATE enquiries SET type = 'contact' WHERE type IN ('charter', 'custom');
UPDATE enquiries SET status = 'resolved' WHERE status = 'closed';
ALTER TABLE enquiries
  DROP INDEX uq_enquiries_reference,
  DROP INDEX idx_enquiries_created,
  DROP INDEX idx_enquiries_department,
  DROP INDEX idx_enquiries_assigned,
  DROP INDEX idx_enquiries_destination,
  DROP COLUMN reference, DROP COLUMN department, DROP COLUMN destination_id, DROP COLUMN destination_text,
  DROP COLUMN departure_location, DROP COLUMN return_date, DROP COLUMN adults, DROP COLUMN children, DROP COLUMN assigned_to,
  MODIFY type ENUM('package', 'contact', 'event', 'mice') NOT NULL,
  MODIFY status ENUM('new', 'in_progress', 'resolved') NOT NULL DEFAULT 'new';

ALTER TABLE service_offerings DROP COLUMN seo_title, DROP COLUMN seo_description;
ALTER TABLE products DROP COLUMN image_focal, DROP COLUMN seo_title, DROP COLUMN seo_description;
ALTER TABLE destinations
  DROP INDEX idx_destinations_region,
  DROP COLUMN region, DROP COLUMN image_focal, DROP COLUMN best_time, DROP COLUMN sort_order, DROP COLUMN seo_title, DROP COLUMN seo_description;

DELETE FROM schema_migrations WHERE version = '008_green_vacations.sql';
