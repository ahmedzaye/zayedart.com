-- Durable intent: a failed network request must not release or change the approved snapshot.
ALTER TABLE writings ADD COLUMN pending_action TEXT CHECK(pending_action IN ('publish','unpublish'));
ALTER TABLE writings ADD COLUMN pending_token TEXT;
ALTER TABLE writings ADD COLUMN pending_at TEXT;
ALTER TABLE writings ADD COLUMN publication_slug TEXT;
ALTER TABLE writings ADD COLUMN published_snapshot TEXT;
