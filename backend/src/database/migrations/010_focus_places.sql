-- The places the company leads with: they open the Destinations and Holidays pages, lowest number first.
-- Additive only. Rollback: migrations/rollback/010_down.sql.
ALTER TABLE destinations ADD COLUMN focus_rank SMALLINT UNSIGNED NULL AFTER sort_order;
