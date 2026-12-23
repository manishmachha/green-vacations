-- Reverses 009_catalogue_styles.sql. NOT run automatically. Back up first.
-- Deletes holiday styles (and their package links) and all stored photo credits.
DELETE FROM categories WHERE type = 'style';
ALTER TABLE categories MODIFY type ENUM('category', 'theme') NOT NULL DEFAULT 'category';
ALTER TABLE gallery_items DROP COLUMN credit, DROP COLUMN source_url;
