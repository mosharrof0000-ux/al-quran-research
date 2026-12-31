# সূরা ফাতিহা — Database-only Book Reader v1

Status: IMPLEMENTED ON ISOLATED BRANCH — CI/LIVE VERIFICATION PENDING

## User-facing output contract

When a user requests the complete Surah Al-Fatihah, the chat response renders seven ayahs in canonical order. Each ayah is presented as:
1. Arabic original text
2. Bengali pronunciation
3. Bengali translation

The layout uses a title and clear verse separators suitable for a printed/book-like reading experience.

## Data authority and fail-closed rules

- Arabic text comes only from the project's canonical master dataset/D1 Research API.
- Bengali pronunciation and Bengali translation come only from the project's separately stored, versioned AI research record.
- The reader must not fetch Quran text, Bengali pronunciation, or translation from a third-party website, external API, browser reader proxy, or conversational AI provider at request time.
- Every AI research ayah must match the master ayah ID and Arabic text exactly.
- All seven records must be present and in order. A partial surah is not displayed as a complete surah.
- If any field is missing, mismatched, or the dataset cannot be loaded, the chat returns a missing-data notice. It must not fill gaps from model knowledge or external sources.
- Display formatting adds headings/separators only; stored Arabic, pronunciation and translation strings are emitted verbatim.
- This reader route returns before Gemini/other conversational providers and identifies itself as project-database-only.

## Stored data and status

- Arabic master source: `data/fatiha-master-v1.json`, dataset version `2026-09-04-fatiha-master-v1`, with seven ayahs marked `text_status=VERIFIED`.
- Bengali translation proposals and Bengali pronunciation proposals: `data/ai-research/fatiha-ai-research-v2.json`, record `AI-RR-S001-FATIHA-001`, version 2, status `AI_RESEARCH_PROVISIONAL`.
- The v2 record preserves the previous version and records `supersedes`; the master Arabic dataset is not changed.
- Bengali pronunciation and translation are AI-generated stored proposals, not human-verified or master-VERIFIED data. The response labels the displayed version `AI_RESEARCH_PROVISIONAL`.

## Implementation

- `backend/worker-entry.js`: detects whole-Surah Fatiha reading requests, loads the master surah and seven matching AI research records, validates IDs/text/status, formats only stored strings, and blocks external/model fallback.
- `backend/research-api.js`: exposes the v2 AI research record and uses a v2 cache key; D1 surah Arabic rows are reconciled against the canonical master dataset for text status.
- `scripts/test-fatiha-book-reader-gate.mjs`: verifies incomplete stored data is blocked, complete stored provisional records render in book order, single-ayah requests are not expanded, and no model call occurs.

## Safety

This change does not overwrite the canonical master dataset or prior AI research version. No third-party Quran data is fetched by the whole-Surah chat response route.


## Project-wide conversational answer policy — extension

- All non-voice chat questions pass the server-side project knowledge gate before any conversational model is called.
- The gate authorizes only VERIFIED, question-scope-matched project records, or explicitly permitted AI_RESEARCH_PROVISIONAL language work from a VERIFIED Arabic master text.
- The reasoning model is used only to interpret and explain the supplied project records. It must not add training-memory facts, web facts, external-source content, or assumptions.
- For ordinary record-based answers, the model must return an answer plus exact evidence quotations. The server validates every evidence quotation against the approved project evidence before returning the answer. The explanation is labelled `AI_GENERATED_FROM_PROJECT_RECORDS`, not `VERIFIED`.
- If no matching record exists, or the model reports insufficient stored evidence, the response fails closed and identifies the missing project evidence.
- Research-memory records are filtered by exact ayah/surah/project scope before they can become answer evidence; an ayah-only record cannot support a broader question.
- The legacy `/reader/*` proxy routes to QuranEnc and Hugging Face have been disabled. They return `410 READER_EXTERNAL_SOURCES_DISABLED` and do not fetch those sources.
- The project's own GitHub repository data and configured project D1 database remain valid storage locations. They are not third-party Quran content sources.
- This policy controls data provenance and evidence use; it does not make model-generated reasoning infallible. Derived analysis remains clearly AI-generated/provisional and must cite the stored evidence used.
