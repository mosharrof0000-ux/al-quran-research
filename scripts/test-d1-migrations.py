#!/usr/bin/env python3
"""Apply the exact production migration/seed chain to disposable SQLite and assert integrity."""
from pathlib import Path
import json
import sqlite3

ROOT = Path(__file__).resolve().parents[1]
db = sqlite3.connect(":memory:")
db.execute("PRAGMA foreign_keys = ON")

for path in sorted((ROOT / "migrations").glob("*.sql")):
    db.executescript(path.read_text(encoding="utf-8"))
    print("APPLIED", path.name)

db.executescript((ROOT / "database" / "pilot_fatiha_v0.1.sql").read_text(encoding="utf-8"))

master_path = ROOT / "data" / "fatiha-master-v1.json"
master = json.loads(master_path.read_text(encoding="utf-8"))
if master.get("status") != "PILOT" or len(master.get("ayahs", [])) != 7:
    raise SystemExit("FAIL first-party master dataset must contain all seven ayahs")
db.execute("""
INSERT OR IGNORE INTO master_dataset
(dataset_version, status, source_file, dataset_json, created_at)
VALUES (?, ?, ?, ?, ?)
""", (master["dataset_version"], master["status"], "data/fatiha-master-v1.json",
      json.dumps(master, ensure_ascii=False), "2026-12-31"))

ai_path = ROOT / "data" / "ai-research" / "fatiha-ai-research-v2.json"
ai = json.loads(ai_path.read_text(encoding="utf-8"))
if ai.get("status") != "AI_RESEARCH_PROVISIONAL" or len(ai.get("ayahs", [])) != 7:
    raise SystemExit("FAIL AI research source must contain seven provisional ayah records")
db.execute("""
INSERT OR IGNORE INTO ai_research_dataset
(record_id, version, status, dataset_version, scope_surah_number, source_file, dataset_json, created_at)
VALUES (?, ?, ?, ?, ?, ?, ?, ?)
""", (ai["record_id"], ai["version"], ai["status"], ai["scope"]["dataset_version"],
      ai["scope"]["surah_number"], "data/ai-research/fatiha-ai-research-v2.json",
      json.dumps(ai, ensure_ascii=False), ai["created_at"]))

master_tables = [
    "project_meta", "schema_migrations", "surah", "ayah", "token", "root", "lemma",
    "morphology", "grammar_annotation", "syntax_relation", "meaning", "translation_edition",
    "translation", "evidence_source", "evidence_link", "research_claim", "analysis_variant",
    "data_release", "change_log", "metric_definition", "metric_run", "extension_registry",
    "external_resource", "sync_state", "concept", "concept_relation", "ai_research_dataset", "master_dataset", "ai_learning_pattern",
]
existing = {row[0] for row in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
missing_tables = sorted(set(master_tables) - existing)
if missing_tables:
    raise SystemExit(f"FAIL missing master research tables: {missing_tables}")
print("PASS master research tables:", len(master_tables))

required_columns = {
    "surah": {"name_bn", "ayah_count"},
    "ayah": {"text_normalized", "text_hash", "text_status", "version"},
    "token": {"arabic", "normalized_arabic", "bengali_pronunciation", "lemma_id", "root_id", "morphology_id"},
    "root": {"root_ar", "root_bn", "note"},
    "morphology": {"pattern_ar", "analysis_text_bn", "certainty"},
}
for table, required in required_columns.items():
    actual = {row[1] for row in db.execute(f"PRAGMA table_info({table})")}
    absent = sorted(required - actual)
    if absent:
        raise SystemExit(f"FAIL {table} missing master columns: {absent}")
print("PASS master column compatibility")

policy = db.execute("SELECT value FROM project_meta WHERE key='research_mode'").fetchone()
if not policy or policy[0] != "AI_ONLY_LANGUAGE_BASED":
    raise SystemExit("FAIL project research policy metadata")
schema_version = db.execute("SELECT value FROM project_meta WHERE key='schema_version'").fetchone()
if not schema_version or schema_version[0] != "1.5":
    raise SystemExit("FAIL project schema version metadata")

checks = {
    "surah": 1,
    "ayah": 7,
    "token": 4,
    "token_lexeme": 4,
    "morphology": 4,
    "pronunciation": 4,
    "root": 3,
    "lexeme": 4,
}
for table, expected in checks.items():
    actual = db.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
    if actual != expected:
        raise SystemExit(f"FAIL {table}: expected {expected}, got {actual}")
    print("PASS", table, actual)

fk_errors = db.execute("PRAGMA foreign_key_check").fetchall()
if fk_errors:
    raise SystemExit(f"FAIL foreign_key_check: {fk_errors}")

# Validate the D1 API's primary joins against the migrated schema.
row = db.execute("""
SELECT s.surah_number, a.ayah_number, a.arabic_text
FROM surah s JOIN ayah a ON a.surah_id=s.surah_id
WHERE s.surah_number=1 AND a.ayah_number=1 AND s.status='ACTIVE' AND a.status='ACTIVE'
""").fetchone()
if not row or row[0] != 1 or row[1] != 1:
    raise SystemExit("FAIL Research API ayah lookup")
tokens = db.execute("""
SELECT t.token_id, p.pronunciation, m.part_of_speech
FROM token t
LEFT JOIN pronunciation p ON p.token_id=t.token_id AND p.language_code='bn'
LEFT JOIN morphology m ON m.token_id=t.token_id
WHERE t.ayah_id='S001-A001' AND t.status='ACTIVE'
ORDER BY t.position
""").fetchall()
if len(tokens) != 4:
    raise SystemExit(f"FAIL Research API token join: expected 4, got {len(tokens)}")
if db.execute("SELECT COUNT(*) FROM source").fetchone()[0] != 0:
    raise SystemExit("FAIL: external reference source records must not be seeded into the project database")
if db.execute("SELECT COUNT(*) FROM evidence_source").fetchone()[0] != 0:
    raise SystemExit("FAIL: external evidence sources must not be imported into the project database")
master_row = db.execute("SELECT status, dataset_json FROM master_dataset WHERE dataset_version=?",
                        (master["dataset_version"],)).fetchone()
if not master_row or master_row[0] != "PILOT" or len(json.loads(master_row[1]).get("ayahs", [])) != 7:
    raise SystemExit("FAIL first-party master dataset missing or incomplete")
ai_row = db.execute("SELECT status, dataset_json FROM ai_research_dataset WHERE record_id=? AND version=?",
                    (ai["record_id"], ai["version"])).fetchone()
if not ai_row or ai_row[0] != "AI_RESEARCH_PROVISIONAL":
    raise SystemExit("FAIL AI research record missing or incorrectly promoted")
if len(json.loads(ai_row[1]).get("ayahs", [])) != 7:
    raise SystemExit("FAIL AI research D1 payload must contain all seven ayahs")

print("PASS first-party master dataset: 7 ayahs")
print("PASS AI research dataset: 7 provisional ayahs")
print("PASS foreign_key_check")
print("PASS Research API joins")
print("PASS first-party-only seed policy")
print("RESULT: D1 migration chain and Fatiha pilot seed are structurally valid.")
