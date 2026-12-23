-- Holiday "styles" join categories and themes, and gallery photos carry their credit and source.
-- Additive only. Rollback: migrations/rollback/009_down.sql.
ALTER TABLE categories MODIFY type ENUM('category', 'theme', 'style') NOT NULL DEFAULT 'category';

ALTER TABLE gallery_items
  ADD COLUMN credit VARCHAR(200) NULL AFTER alt_text,
  ADD COLUMN source_url VARCHAR(500) NULL AFTER credit;
