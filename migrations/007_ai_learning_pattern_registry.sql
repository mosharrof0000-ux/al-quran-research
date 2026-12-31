-- Migration 007: privacy-preserving AI learning pattern registry.
-- Stores aggregate intent counts and generated question templates only.
-- Never stores raw user messages, Quran text, translations, or research claims.
CREATE TABLE IF NOT EXISTS ai_learning_pattern (
  pattern_key TEXT PRIMARY KEY,
  intent TEXT NOT NULL,
  scope TEXT NOT NULL,
  success_count INTEGER NOT NULL DEFAULT 0 CHECK (success_count >= 0),
  failure_count INTEGER NOT NULL DEFAULT 0 CHECK (failure_count >= 0),
  suggested_questions_json TEXT NOT NULL DEFAULT '[]',
  source_dataset_version TEXT,
  engine_version TEXT NOT NULL,
  first_seen_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'OBSERVED' CHECK (status IN ('OBSERVED','CANDIDATE','TESTED','REJECTED'))
);
CREATE INDEX IF NOT EXISTS idx_ai_learning_pattern_intent
  ON ai_learning_pattern(intent, scope, last_seen_at);
UPDATE project_meta SET value='1.5' WHERE key='schema_version';
UPDATE dataset_release SET schema_version='1.5';
UPDATE api_schema_version SET schema_version='1.5' WHERE api_version='1.1';
INSERT OR IGNORE INTO schema_migrations(version, applied_at, description)
VALUES ('1.5', '2027-01-01', 'Privacy-preserving aggregate AI learning pattern registry');
