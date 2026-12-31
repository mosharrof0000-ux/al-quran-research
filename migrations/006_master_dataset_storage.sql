-- Migration 006: First-party master dataset stored in D1.
-- When DB is configured, Research API must read the master text/provenance here
-- and must not silently fetch a remote copy from GitHub.

CREATE TABLE IF NOT EXISTS master_dataset (
  dataset_version TEXT PRIMARY KEY,
  status TEXT NOT NULL,
  source_file TEXT NOT NULL,
  dataset_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_master_dataset_status
  ON master_dataset(status, created_at);

UPDATE project_meta SET value='1.4' WHERE key='schema_version';
UPDATE dataset_release SET schema_version='1.4';
UPDATE api_schema_version SET schema_version='1.4' WHERE api_version='1.1';

INSERT OR IGNORE INTO schema_migrations(version, applied_at, description)
VALUES ('1.4', '2026-12-31', 'Store first-party master dataset in D1; remove runtime GitHub dataset dependency');

