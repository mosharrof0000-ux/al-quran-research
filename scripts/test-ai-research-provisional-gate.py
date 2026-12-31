from pathlib import Path

gate = Path("backend/project-knowledge-gate.js").read_text(encoding="utf-8")
worker = Path("backend/worker-entry.js").read_text(encoding="utf-8")
assert "AI_RESEARCH_ALLOWED_PROVISIONAL" in gate
assert "languageResearchRequested&&textVerified" in gate
assert "AI_RESEARCH_PROVISIONAL" in worker
assert "persisted:false" in worker
assert "AI_RESEARCH_MUST_REMAIN_SEPARATE_FROM_VERIFIED_MASTER" in worker
assert "if(!aiResearchAllowed&&!evidenceStrings.length)" in worker
assert "const aiResearchAllowed=Boolean(research.reference_detected&&research.used&&research.provenance?.text_status==='VERIFIED'" in worker
print("PASS: verified ayah text enables provisional AI language research only")
print("PASS: AI output remains provisional and is not marked persisted or VERIFIED")
