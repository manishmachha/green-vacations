-- Events and MICE modules: the service types shown on the website, an inspiration gallery for each,
-- structured fields on enquiries, and per-module navigation menus.

CREATE TABLE service_offerings (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  module ENUM('events', 'mice') NOT NULL,
  name VARCHAR(120) NOT NULL,
  slug VARCHAR(140) NOT NULL,
  tagline VARCHAR(200) NULL,
  short_description VARCHAR(500) NOT NULL,
  description TEXT NULL,
  icon VARCHAR(40) NULL,
  hero_image_url VARCHAR(500) NULL,
  -- "What we handle" bullets, e.g. ["Venue sourcing", "Guest logistics"]
  highlights JSON NULL,
  status ENUM('draft', 'published') NOT NULL DEFAULT 'published',
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_offerings_slug (slug),
  KEY idx_offerings_listing (module, status, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE showcase_items (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  module ENUM('events', 'mice') NOT NULL,
  offering_id INT UNSIGNED NULL,
  title VARCHAR(160) NOT NULL,
  caption VARCHAR(300) NULL,
  image_url VARCHAR(500) NOT NULL,
  location VARCHAR(120) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_showcase_listing (module, is_active, sort_order),
  CONSTRAINT fk_showcase_offering FOREIGN KEY (offering_id) REFERENCES service_offerings (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

ALTER TABLE enquiries MODIFY type ENUM('package', 'contact', 'event', 'mice') NOT NULL;
ALTER TABLE enquiries
  ADD COLUMN offering_id INT UNSIGNED NULL AFTER product_id,
  ADD COLUMN company VARCHAR(160) NULL AFTER phone,
  ADD COLUMN preferred_date DATE NULL AFTER travellers,
  ADD COLUMN guest_count INT UNSIGNED NULL AFTER preferred_date,
  ADD COLUMN budget_range VARCHAR(60) NULL AFTER guest_count,
  ADD COLUMN preferred_location VARCHAR(160) NULL AFTER budget_range,
  ADD KEY idx_enquiries_offering (offering_id),
  ADD CONSTRAINT fk_enquiries_offering FOREIGN KEY (offering_id) REFERENCES service_offerings (id) ON DELETE SET NULL;

-- Header menu items belong to a module so the navigation changes as visitors move between them.
ALTER TABLE cms_menu_items ADD COLUMN module ENUM('home', 'holidays', 'events', 'mice') NOT NULL DEFAULT 'holidays' AFTER location;
ALTER TABLE cms_menu_items DROP INDEX idx_menu_location, ADD KEY idx_menu_location (location, module, is_active, sort_order);

ALTER TABLE cms_sections MODIFY section_type ENUM('hero', 'featured_products', 'trending_destinations', 'popular_tours', 'recommended', 'offers', 'collection', 'categories', 'featured_itineraries', 'promo_banner', 'why_choose_us', 'testimonials', 'how_it_works', 'modules', 'events_spotlight', 'mice_spotlight') NOT NULL;
