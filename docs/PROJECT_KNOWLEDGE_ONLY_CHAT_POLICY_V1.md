# Project Knowledge-Only Chat Policy v1

## Goal
The production chat server may answer only from project-owned, approved, scope-matching research evidence. Model knowledge is never a substitute for missing project records.

## Enforcement
- Gate runs in `backend/worker-entry.js` before direct Gemini, the legacy Worker provider, or recovery providers.
- `mode=voice` remains exempt because it performs speech transcription/correction, not Quranic question answering.
- Read-only Research API and diagnostics remain available; they do not generate chat answers.
- A missing ayah record, draft/pending record, unapproved analysis, or out-of-scope record produces a deterministic Bengali refusal.
- Gemini, Cloudflare AI and recovery providers are unreachable for a blocked chat request.
- Project governance documents and model memory are not answer evidence by themselves.

## Evidence rules
- Text-only ayah requests require `text_status=VERIFIED` or an approved, matching ayah research record.
- Analysis/translation/word/root/grammar requests require `analysis_status=VERIFIED` or an approved, matching ayah research record.
- General/whole-surah questions require an explicitly whole-surah or project-scoped `VERIFIED` record. An ayah-scoped record cannot support a whole-surah overview.
- A research memory record is eligible only when record status is `VERIFIED`, it has at least one non-empty finding and every finding is also `VERIFIED`, and it has source references.
- `DRAFT`, `DRAFT_UNREVIEWED`, `PENDING_REVIEW`, `DISPUTED`, and `SUPERSEDED` records cannot authorize answers.

## Operational notes
- This branch contains code and tests only. It does not deploy the Worker, change secrets, alter D1/R2, or modify `main`.
- Production promotion requires successful repository checks and explicit approval.
