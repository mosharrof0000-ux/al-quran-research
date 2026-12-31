-- Migration 004: Versioned AI-only language research records in D1.
-- The project dataset is first-party repository data; no external Quran content is imported.
-- AI research remains provisional and is never promoted to VERIFIED automatically.

CREATE TABLE IF NOT EXISTS ai_research_dataset (
  record_id TEXT NOT NULL,
  version INTEGER NOT NULL CHECK (version >= 1),
  status TEXT NOT NULL CHECK (status = 'AI_RESEARCH_PROVISIONAL'),
  dataset_version TEXT NOT NULL,
  scope_surah_number INTEGER NOT NULL CHECK (scope_surah_number BETWEEN 1 AND 114),
  source_file TEXT NOT NULL,
  dataset_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (record_id, version)
);

CREATE INDEX IF NOT EXISTS idx_ai_research_scope
  ON ai_research_dataset(scope_surah_number, status, version);

UPDATE dataset_release SET schema_version='1.2';
UPDATE api_schema_version SET schema_version='1.2' WHERE api_version='1.1';

INSERT OR IGNORE INTO schema_migrations(version, applied_at, description)
VALUES ('1.2', '2026-12-31', 'Versioned AI-only provisional research dataset storage');

