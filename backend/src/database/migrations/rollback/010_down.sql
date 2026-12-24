-- Reverses 010_focus_places.sql. NOT run automatically. Back up first.
-- Deletes the focus order; destinations and packages are kept.
ALTER TABLE destinations DROP COLUMN focus_rank;
