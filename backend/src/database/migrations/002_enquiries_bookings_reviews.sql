-- Enquiries / contact messages, bookings and reviews

CREATE TABLE enquiries (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  type ENUM('package', 'contact') NOT NULL,
  product_id INT UNSIGNED NULL,
  user_id INT UNSIGNED NULL,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(30) NULL,
  subject VARCHAR(200) NULL,
  travel_date DATE NULL,
  travellers SMALLINT UNSIGNED NULL,
  message TEXT NOT NULL,
  status ENUM('new', 'in_progress', 'resolved') NOT NULL DEFAULT 'new',
  admin_notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_enquiries_status (status, created_at),
  KEY idx_enquiries_type (type, created_at),
  KEY idx_enquiries_product (product_id),
  CONSTRAINT fk_enquiries_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE SET NULL,
  CONSTRAINT fk_enquiries_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Booking requests. Payment is not collected online yet; the team confirms each request.
-- Product name and price are copied so the booking stays correct if the package changes later.
CREATE TABLE bookings (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  reference VARCHAR(16) NOT NULL,
  user_id INT UNSIGNED NOT NULL,
  product_id INT UNSIGNED NULL,
  product_title VARCHAR(200) NOT NULL,
  product_slug VARCHAR(220) NOT NULL,
  destination_name VARCHAR(120) NOT NULL,
  travel_date DATE NOT NULL,
  travellers SMALLINT UNSIGNED NOT NULL,
  price_per_person DECIMAL(12,2) NOT NULL,
  total_price DECIMAL(12,2) NOT NULL,
  contact_name VARCHAR(120) NOT NULL,
  contact_email VARCHAR(190) NOT NULL,
  contact_phone VARCHAR(30) NOT NULL,
  special_requests TEXT NULL,
  status ENUM('pending', 'confirmed', 'cancelled', 'completed') NOT NULL DEFAULT 'pending',
  admin_notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_bookings_reference (reference),
  KEY idx_bookings_user (user_id, created_at),
  KEY idx_bookings_status (status, created_at),
  CONSTRAINT fk_bookings_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_bookings_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE reviews (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  product_id INT UNSIGNED NOT NULL,
  user_id INT UNSIGNED NOT NULL,
  rating TINYINT UNSIGNED NOT NULL,
  title VARCHAR(120) NULL,
  comment TEXT NOT NULL,
  status ENUM('published', 'hidden') NOT NULL DEFAULT 'published',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_reviews_product_user (product_id, user_id),
  KEY idx_reviews_listing (product_id, status, created_at),
  KEY idx_reviews_status (status, created_at),
  CONSTRAINT fk_reviews_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE,
  CONSTRAINT fk_reviews_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Ratings are now computed from real reviews. Earlier placeholder ratings are cleared.
ALTER TABLE products ADD COLUMN review_count INT UNSIGNED NOT NULL DEFAULT 0 AFTER rating;
UPDATE products SET rating = 0, review_count = 0;

ALTER TABLE cms_sections MODIFY section_type ENUM('hero', 'featured_products', 'trending_destinations', 'popular_tours', 'recommended', 'offers', 'collection', 'categories', 'featured_itineraries', 'promo_banner', 'why_choose_us') NOT NULL;
