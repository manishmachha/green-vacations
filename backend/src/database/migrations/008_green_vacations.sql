-- Green Vacations: destination regions, charters, managed gallery, enquiry references and
-- history, booking review states, review moderation and a durable email outbox.
-- Additive only: no column or table is dropped and existing rows are carried forward.
-- Rollback: migrations/rollback/008_down.sql (back up first).

-- ---------------------------------------------------------------------------
-- Catalogue
-- ---------------------------------------------------------------------------
ALTER TABLE destinations
  ADD COLUMN region ENUM('india', 'europe', 'asia', 'middle_east', 'americas', 'africa', 'oceania') NOT NULL DEFAULT 'asia' AFTER country,
  ADD COLUMN image_focal VARCHAR(16) NULL AFTER image_url,
  ADD COLUMN best_time VARCHAR(160) NULL AFTER image_focal,
  ADD COLUMN sort_order INT NOT NULL DEFAULT 0 AFTER trending_rank,
  ADD COLUMN seo_title VARCHAR(160) NULL,
  ADD COLUMN seo_description VARCHAR(320) NULL,
  ADD KEY idx_destinations_region (is_active, region, sort_order);

UPDATE destinations SET region = 'india' WHERE country = 'India';

ALTER TABLE products
  ADD COLUMN image_focal VARCHAR(16) NULL AFTER hero_image_url,
  ADD COLUMN seo_title VARCHAR(160) NULL,
  ADD COLUMN seo_description VARCHAR(320) NULL;

-- ---------------------------------------------------------------------------
-- Services: Events, MICE and Charters share one table
-- ---------------------------------------------------------------------------
ALTER TABLE service_offerings
  MODIFY module ENUM('events', 'mice', 'charters') NOT NULL,
  ADD COLUMN seo_title VARCHAR(160) NULL,
  ADD COLUMN seo_description VARCHAR(320) NULL;

ALTER TABLE showcase_items MODIFY module ENUM('events', 'mice', 'charters') NOT NULL;

-- ---------------------------------------------------------------------------
-- Enquiries
-- ---------------------------------------------------------------------------
ALTER TABLE enquiries
  MODIFY type ENUM('package', 'contact', 'event', 'mice', 'charter', 'custom') NOT NULL,
  MODIFY status ENUM('new', 'in_progress', 'resolved', 'closed') NOT NULL DEFAULT 'new',
  ADD COLUMN reference VARCHAR(16) NULL AFTER id,
  ADD COLUMN department ENUM('general', 'domestic', 'europe', 'international') NOT NULL DEFAULT 'general' AFTER type,
  ADD COLUMN destination_id INT UNSIGNED NULL AFTER offering_id,
  ADD COLUMN destination_text VARCHAR(160) NULL AFTER destination_id,
  ADD COLUMN departure_location VARCHAR(160) NULL AFTER destination_text,
  ADD COLUMN return_date DATE NULL AFTER travel_date,
  ADD COLUMN adults SMALLINT UNSIGNED NULL AFTER travellers,
  ADD COLUMN children SMALLINT UNSIGNED NULL AFTER adults,
  ADD COLUMN assigned_to INT UNSIGNED NULL AFTER status;

UPDATE enquiries SET reference = CONCAT('GV-E-', LPAD(id, 6, '0')) WHERE reference IS NULL;

ALTER TABLE enquiries
  MODIFY reference VARCHAR(16) NOT NULL,
  ADD UNIQUE KEY uq_enquiries_reference (reference),
  ADD KEY idx_enquiries_created (created_at),
  ADD KEY idx_enquiries_department (department, status, created_at),
  ADD KEY idx_enquiries_assigned (assigned_to, status),
  ADD KEY idx_enquiries_destination (destination_id),
  ADD CONSTRAINT fk_enquiries_destination FOREIGN KEY (destination_id) REFERENCES destinations (id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_enquiries_assignee FOREIGN KEY (assigned_to) REFERENCES users (id) ON DELETE SET NULL;

CREATE TABLE enquiry_events (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  enquiry_id INT UNSIGNED NOT NULL,
  actor_id INT UNSIGNED NULL,
  event_type ENUM('received', 'status', 'assignment', 'department', 'note', 'email') NOT NULL,
  detail VARCHAR(500) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_enquiry_events (enquiry_id, id),
  CONSTRAINT fk_enquiry_events_enquiry FOREIGN KEY (enquiry_id) REFERENCES enquiries (id) ON DELETE CASCADE,
  CONSTRAINT fk_enquiry_events_actor FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------------------
-- Bookings: a submitted form is a request, never a confirmation
-- ---------------------------------------------------------------------------
ALTER TABLE bookings
  MODIFY status ENUM('pending', 'requested', 'under_review', 'confirmed', 'cancelled', 'completed') NOT NULL DEFAULT 'requested';

UPDATE bookings SET status = 'requested' WHERE status = 'pending';

ALTER TABLE bookings
  MODIFY status ENUM('requested', 'under_review', 'confirmed', 'cancelled', 'completed') NOT NULL DEFAULT 'requested',
  ADD COLUMN adults SMALLINT UNSIGNED NULL AFTER travellers,
  ADD COLUMN children SMALLINT UNSIGNED NULL AFTER adults,
  ADD COLUMN traveller_names JSON NULL AFTER children,
  ADD COLUMN currency CHAR(3) NOT NULL DEFAULT 'INR' AFTER total_price,
  ADD KEY idx_bookings_created (created_at);

CREATE TABLE booking_events (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  booking_id INT UNSIGNED NOT NULL,
  actor_id INT UNSIGNED NULL,
  event_type ENUM('received', 'status', 'note', 'email') NOT NULL,
  detail VARCHAR(500) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_booking_events (booking_id, id),
  CONSTRAINT fk_booking_events_booking FOREIGN KEY (booking_id) REFERENCES bookings (id) ON DELETE CASCADE,
  CONSTRAINT fk_booking_events_actor FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------------------
-- Email outbox: a message is stored with the record it belongs to, then delivered
-- ---------------------------------------------------------------------------
CREATE TABLE email_outbox (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  kind VARCHAR(40) NOT NULL,
  to_address VARCHAR(320) NOT NULL,
  reply_to VARCHAR(190) NULL,
  subject VARCHAR(255) NOT NULL,
  html MEDIUMTEXT NOT NULL,
  text_body MEDIUMTEXT NULL,
  status ENUM('pending', 'sending', 'sent', 'failed', 'skipped') NOT NULL DEFAULT 'pending',
  attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  last_error VARCHAR(500) NULL,
  next_attempt_at DATETIME NOT NULL,
  related_type ENUM('enquiry', 'booking') NULL,
  related_id INT UNSIGNED NULL,
  sent_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_outbox_due (status, next_attempt_at),
  KEY idx_outbox_related (related_type, related_id),
  KEY idx_outbox_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------------------
-- Reviews are moderated before they appear
-- ---------------------------------------------------------------------------
ALTER TABLE reviews
  MODIFY status ENUM('pending', 'published', 'hidden', 'rejected') NOT NULL DEFAULT 'pending',
  ADD COLUMN is_featured TINYINT(1) NOT NULL DEFAULT 0 AFTER status,
  ADD KEY idx_reviews_featured (status, is_featured, created_at);

-- ---------------------------------------------------------------------------
-- CMS
-- ---------------------------------------------------------------------------
-- Section types are validated by the application, so new ones need no schema change.
ALTER TABLE cms_sections MODIFY section_type VARCHAR(40) NOT NULL;

ALTER TABLE cms_pages
  ADD COLUMN eyebrow VARCHAR(80) NULL AFTER title,
  ADD COLUMN subtitle VARCHAR(400) NULL AFTER eyebrow,
  ADD COLUMN hero_image_url VARCHAR(500) NULL AFTER subtitle,
  ADD COLUMN hero_focal VARCHAR(16) NULL AFTER hero_image_url;

CREATE TABLE gallery_categories (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(80) NOT NULL,
  slug VARCHAR(100) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE KEY uq_gallery_categories_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE gallery_items (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  category_id INT UNSIGNED NULL,
  destination_id INT UNSIGNED NULL,
  title VARCHAR(160) NOT NULL,
  caption VARCHAR(300) NULL,
  alt_text VARCHAR(200) NOT NULL,
  image_url VARCHAR(500) NOT NULL,
  orientation ENUM('landscape', 'portrait', 'square') NOT NULL DEFAULT 'landscape',
  sort_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_gallery_listing (is_active, sort_order),
  KEY idx_gallery_category (category_id, is_active, sort_order),
  KEY idx_gallery_destination (destination_id, is_active, sort_order),
  CONSTRAINT fk_gallery_category FOREIGN KEY (category_id) REFERENCES gallery_categories (id) ON DELETE SET NULL,
  CONSTRAINT fk_gallery_destination FOREIGN KEY (destination_id) REFERENCES destinations (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
