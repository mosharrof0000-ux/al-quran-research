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

## Output-level boundary
- The model must return only a JSON array of verbatim evidence quotes.
- The server extracts only fields allowed for the requested evidence type: verified Arabic text, verified translation fields, verified analysis fields, or findings from fully VERIFIED memory records.
- Every returned quote must be an exact substring of that approved evidence corpus. Paraphrases, new claims, unsupported explanations, malformed output, and quotes from pending fields are rejected.
- The user receives only the exact verified source fragments; no model-generated connective explanation is returned.
- Non-verified memory records are removed from the model prompt entirely.


---

## Final policy amendment — AI language research is answerable (2026-12-31)

এই amendment-এর উদ্দেশ্য হলো পূর্বের verified-only/human-approved-only response restriction-এর সঙ্গে প্রকল্পের চূড়ান্ত সিদ্ধান্তের বিরোধ দূর করা।

1. AI নিজেই ভাষাভিত্তিক গবেষণা করবে। Human research, creed, sect, doctrine বা human approval AI_RESEARCH তৈরির পূর্বশর্ত নয়।
2. Chat system scope-matching AI_RESEARCH evidence ব্যবহার করতে পারবে, যদি response-এ সেটিকে AI-generated research হিসেবে স্পষ্ট label করা হয় এবং provenance, confidence ও uncertainty সংযুক্ত থাকে।
3. AI_RESEARCH evidence ব্যবহার করা মানে সেটিকে VERIFIED বলা নয়। Human-reviewed/verified evidence আলাদা status ও provenance-এ থাকবে।
4. Answering policy কেবল verbatim quote array-তে সীমাবদ্ধ থাকবে না; ভাষাগত বিশ্লেষণ, অনুবাদ-প্রস্তাব ও reasoning summary দেওয়া যাবে, তবে প্রতিটি factual claim-কে project evidence/source-এর সঙ্গে traceable হতে হবে।
5. ধর্মীয় মতবাদ/আকিদা AI-এর answer policy বা evidence authority নয়। কোনো মতবাদভিত্তিক প্রশ্নের উত্তর linguistic evidence-এর সীমার মধ্যে দিতে হবে।
6. Missing evidence হলে AI গবেষণা শুরু/সম্পূর্ণ করার workflow চালাবে অথবা স্পষ্টভাবে AI_RESEARCH_INCOMPLETE জানাবে; পুরোনো deterministic refusal-কে চূড়ান্ত গবেষণা-সমাপ্তি হিসেবে দেখাবে না।
7. পূর্ববর্তী এই নথির VERIFIED-only memory eligibility এবং exact-quote-only output rules কেবল human-verified evidence path-এর জন্য প্রযোজ্য থাকবে; এগুলো AI_RESEARCH path বন্ধ করতে পারবে না।

**Implementation warning:** এই নথি policy নির্ধারণ করে। backend/worker-entry.js, project knowledge gate, research record schema, API, frontend response rendering ও tests-এ সমতুল্য পরিবর্তন না হওয়া পর্যন্ত live runtime পুরোনো gate-এ চলতে পারে। Documentation update-কে runtime implementation বলে দাবি করা যাবে না।
